import crypto from 'node:crypto';
import { env } from '../config/env.js';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError
} from '../utils/appError.js';
import {
  generarCodigoVerificacion,
  generarTokenAleatorio,
  hashPassword,
  sha256
} from '../utils/crypto.js';
import { firmarJwt } from '../utils/jwt.js';
import {
  crearCadenaValidacionLogin,
  crearCadenaValidacionReenvio,
  crearCadenaValidacionRegistro,
  crearCadenaValidacionVerificar
} from '../patterns/chain/ValidadorAuthChain.js';

function compararHashesSeguros(hexA, hexB) {
  if (!hexA || !hexB || hexA.length !== hexB.length) return false;
  return crypto.timingSafeEqual(Buffer.from(hexA, 'hex'), Buffer.from(hexB, 'hex'));
}

const PREFIJOS_REDIRECT_SEGUROS = [
  'http://localhost:',
  'http://127.0.0.1:',
  'miapp://',
  'exp://'
];

function validarRedirectOAuth(redirectTo) {
  if (!redirectTo || typeof redirectTo !== 'string') return null;
  const limpio = redirectTo.trim();
  if (!limpio) return null;
  if (limpio === env.appRedirectUrl) return limpio;
  if (PREFIJOS_REDIRECT_SEGUROS.some((prefijo) => limpio.startsWith(prefijo))) {
    return limpio;
  }
  try {
    const parsed = new URL(limpio);
    if (parsed.protocol === 'https:' && parsed.hostname.endsWith('.vercel.app')) {
      return limpio;
    }
  } catch {
    return null;
  }
  return null;
}

function extraerRedirectDeState(stateRaw) {
  if (!stateRaw || typeof stateRaw !== 'string' || !stateRaw.includes('.')) {
    return null;
  }
  const [, encoded] = stateRaw.split('.');
  if (!encoded) return null;
  try {
    const decodificado = Buffer.from(encoded, 'base64url').toString('utf8');
    return validarRedirectOAuth(decodificado);
  } catch {
    return null;
  }
}

export class AuthService {
  #cuentaRepository;
  #identidadRepository;
  #verificacionRepository;
  #oauthRepository;
  #busEventos;
  #estrategias;

  constructor({
    cuentaRepository,
    identidadRepository,
    verificacionRepository,
    oauthRepository,
    busEventos,
    estrategias
  }) {
    this.#cuentaRepository = cuentaRepository;
    this.#identidadRepository = identidadRepository;
    this.#verificacionRepository = verificacionRepository;
    this.#oauthRepository = oauthRepository;
    this.#busEventos = busEventos;
    this.#estrategias = estrategias;
  }

  async registrar(datosEntrada) {
    const { correo, password, nombre } = crearCadenaValidacionRegistro().manejar({
      ...datosEntrada
    });

    const existente = await this.#cuentaRepository.buscarPorCorreo(correo);
    if (existente) {
      throw new ConflictError('El correo electronico ya esta registrado');
    }

    const passwordHash = await hashPassword(password);
    const cuenta = await this.#cuentaRepository.crear({
      correo,
      nombre,
      passwordHash,
      verificada: false
    });

    const codigoPlano = generarCodigoVerificacion();
    const expiraEn = new Date(Date.now() + env.verificacionExpiraMinutos * 60 * 1000);

    await this.#verificacionRepository.crear({
      cuentaId: cuenta.id,
      codigoHash: sha256(codigoPlano),
      expiraEn
    });

    const resultadosEventos = await this.#busEventos.publicar('CUENTA_REGISTRADA', {
      cuentaId: cuenta.id,
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      codigo: codigoPlano,
      expiraMinutos: env.verificacionExpiraMinutos
    });

    const resultadoCorreo = resultadosEventos.find(
      (r) => r.observador === 'ObservadorCorreoVerificacion'
    );
    const correoEnviado = Boolean(resultadoCorreo?.ok);

    return {
      mensaje: correoEnviado
        ? 'Cuenta registrada. Revisa tu correo para verificar la cuenta.'
        : 'Cuenta registrada, pero no fue posible enviar el correo de verificacion. Usa la opcion de reenvio.',
      correoEnviado,
      ...(correoEnviado ? {} : { detalleEnvio: resultadoCorreo?.error || 'Error al enviar correo' }),
      usuario: cuenta.toJSON()
    };
  }

  async verificarCorreo(datosEntrada) {
    const { correo, codigo } = crearCadenaValidacionVerificar().manejar({
      ...datosEntrada
    });

    const cuenta = await this.#cuentaRepository.buscarPorCorreo(correo);
    if (!cuenta) {
      throw new BadRequestError('Codigo de verificacion invalido, usado o expirado');
    }

    if (cuenta.verificada) {
      throw new BadRequestError('La cuenta ya se encuentra verificada');
    }

    const registro = await this.#verificacionRepository.buscarUltimoActivo(cuenta.id);
    if (
      !registro ||
      registro.usado ||
      registro.estaVencido() ||
      registro.excedioIntentos(env.verificacionMaxIntentos)
    ) {
      throw new BadRequestError('Codigo de verificacion invalido, usado o expirado');
    }

    const coincide = compararHashesSeguros(sha256(codigo), registro.codigoHash);
    if (!coincide) {
      const actualizado = await this.#verificacionRepository.registrarIntentoFallido(
        registro.id,
        env.verificacionMaxIntentos
      );
      const restantes = Math.max(0, env.verificacionMaxIntentos - actualizado.intentos);
      throw new BadRequestError('Codigo de verificacion invalido', [
        restantes > 0
          ? `Intentos restantes: ${restantes}`
          : 'Se agoto el maximo de intentos. Solicita un nuevo codigo.'
      ]);
    }

    await this.#verificacionRepository.marcarUsado(registro.id);
    const cuentaActualizada = await this.#cuentaRepository.marcarVerificada(cuenta.id);

    await this.#busEventos.publicar('CUENTA_VERIFICADA', {
      cuentaId: cuentaActualizada.id,
      correo: cuentaActualizada.correo
    });

    return {
      mensaje: 'Correo verificado exitosamente. Ya puedes iniciar sesion.',
      usuario: cuentaActualizada.toJSON()
    };
  }

  async reenviarVerificacion(datosEntrada) {
    const { correo } = crearCadenaValidacionReenvio().manejar({
      ...datosEntrada
    });

    const cuenta = await this.#cuentaRepository.buscarPorCorreo(correo);
    if (!cuenta) {
      throw new NotFoundError('No existe una cuenta registrada con ese correo');
    }

    if (cuenta.verificada) {
      throw new BadRequestError('La cuenta ya esta verificada');
    }

    await this.#verificacionRepository.invalidarPendientes(cuenta.id);

    const codigoPlano = generarCodigoVerificacion();
    const expiraEn = new Date(Date.now() + env.verificacionExpiraMinutos * 60 * 1000);

    await this.#verificacionRepository.crear({
      cuentaId: cuenta.id,
      codigoHash: sha256(codigoPlano),
      expiraEn
    });

    const resultadosEventos = await this.#busEventos.publicar('VERIFICACION_REENVIADA', {
      cuentaId: cuenta.id,
      correo: cuenta.correo,
      nombre: cuenta.nombre,
      codigo: codigoPlano,
      expiraMinutos: env.verificacionExpiraMinutos
    });

    const resultadoCorreo = resultadosEventos.find(
      (r) => r.observador === 'ObservadorCorreoVerificacion'
    );
    const correoEnviado = Boolean(resultadoCorreo?.ok);

    return {
      mensaje: correoEnviado
        ? 'Se envio un nuevo codigo de verificacion a tu correo.'
        : 'Se genero un nuevo codigo, pero ocurrio un error al enviar el correo. Intenta de nuevo mas tarde.',
      correoEnviado,
      ...(correoEnviado ? {} : { detalleEnvio: resultadoCorreo?.error || 'Error al enviar correo' })
    };
  }

  async loginCorreo(datosEntrada) {
    const credenciales = crearCadenaValidacionLogin().manejar({
      ...datosEntrada
    });

    const cuenta = await this.#estrategias.correo.autenticar(credenciales);
    const token = firmarJwt(cuenta);

    await this.#busEventos.publicar('SESION_INICIADA', {
      cuentaId: cuenta.id,
      correo: cuenta.correo,
      proveedor: 'correo'
    });

    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      usuario: cuenta.toJSON()
    };
  }

  async iniciarOAuth(proveedor, redirectTo = null) {
    const estrategia = this.#estrategias[proveedor];
    if (!estrategia) {
      throw new BadRequestError(`Proveedor OAuth no soportado: ${proveedor}`);
    }

    const redirectValidado = validarRedirectOAuth(redirectTo);
    const tokenAleatorio = generarTokenAleatorio(24);
    const state = redirectValidado
      ? `${tokenAleatorio}.${Buffer.from(redirectValidado, 'utf8').toString('base64url')}`
      : tokenAleatorio;
    const expiraEn = new Date(Date.now() + 10 * 60 * 1000);

    await this.#oauthRepository.guardarEstado({
      stateHash: sha256(state),
      proveedor,
      expiraEn
    });

    return estrategia.construirUrlAutorizacion(state);
  }

  async procesarCallbackOAuth(proveedor, query) {
    if (query?.error) {
      throw new BadRequestError('Inicio de sesion cancelado o denegado por el usuario', [
        query.error_description || query.error
      ]);
    }

    if (!query?.code || !query?.state) {
      throw new BadRequestError('Faltan los parametros code o state en el callback OAuth');
    }

    const stateRaw = String(query.state);
    const estadoValido = await this.#oauthRepository.consumirEstado({
      stateHash: sha256(stateRaw),
      proveedor
    });

    if (!estadoValido) {
      throw new UnauthorizedError('El parametro state OAuth es invalido, ya fue usado o expiro');
    }

    const estrategia = this.#estrategias[proveedor];
    const perfil = await estrategia.autenticar({ code: String(query.code) });

    const cuenta = await this.#resolverOVincularCuentaOAuth(perfil);

    const codigoOAuth = generarTokenAleatorio(24);
    const expiraEn = new Date(Date.now() + env.oauthCodeExpiraMinutos * 60 * 1000);

    await this.#oauthRepository.guardarCodigoOAuth({
      cuentaId: cuenta.id,
      codigoHash: sha256(codigoOAuth),
      expiraEn
    });

    await this.#busEventos.publicar('SESION_OAUTH_EMITIDA', {
      cuentaId: cuenta.id,
      correo: cuenta.correo,
      proveedor
    });

    const destino = extraerRedirectDeState(stateRaw) || env.appRedirectUrl;
    const separador = destino.includes('?') ? '&' : '?';
    return `${destino}${separador}codigo=${encodeURIComponent(codigoOAuth)}`;
  }

  async #resolverOVincularCuentaOAuth(perfil) {
    const identidadExistente = await this.#identidadRepository.buscarPorProveedorYUsuario(
      perfil.proveedor,
      perfil.proveedorUsuarioId
    );

    if (identidadExistente) {
      let cuenta = await this.#cuentaRepository.buscarPorId(identidadExistente.cuentaId);
      if (cuenta && !cuenta.verificada) {
        cuenta = await this.#cuentaRepository.anularPasswordYVerificar(cuenta.id);
      }
      return cuenta;
    }

    let cuenta = await this.#cuentaRepository.buscarPorCorreo(perfil.correo);
    if (cuenta) {
      if (!cuenta.verificada) {
        cuenta = await this.#cuentaRepository.anularPasswordYVerificar(cuenta.id);
      }
    } else {
      cuenta = await this.#cuentaRepository.crear({
        correo: perfil.correo,
        nombre: perfil.nombre,
        passwordHash: null,
        verificada: true
      });
    }

    await this.#identidadRepository.crearOVincular({
      cuentaId: cuenta.id,
      proveedor: perfil.proveedor,
      proveedorUsuarioId: perfil.proveedorUsuarioId,
      correoProveedor: perfil.correo,
      nombreProveedor: perfil.nombre
    });

    return cuenta;
  }

  async canjearCodigoOAuth({ codigo }) {
    if (!codigo || typeof codigo !== 'string' || !codigo.trim()) {
      throw new BadRequestError('Datos invalidos', ['codigo: es obligatorio']);
    }

    const cuentaId = await this.#oauthRepository.consumirCodigoOAuth(sha256(codigo.trim()));
    if (!cuentaId) {
      throw new UnauthorizedError('Codigo OAuth invalido, ya utilizado o expirado');
    }

    const cuenta = await this.#cuentaRepository.buscarPorId(cuentaId);
    if (!cuenta) {
      throw new UnauthorizedError('Cuenta asociada no encontrada');
    }

    const token = firmarJwt(cuenta);

    return {
      token,
      tipo: 'Bearer',
      expiraEn: env.jwtExpiresIn,
      usuario: cuenta.toJSON()
    };
  }

  async obtenerPerfil(cuentaId) {
    const cuenta = await this.#cuentaRepository.buscarPorId(cuentaId);
    if (!cuenta) {
      throw new NotFoundError('Cuenta no encontrada');
    }

    const identidades = await this.#identidadRepository.listarPorCuenta(cuenta.id);
    const metodosAcceso = [];
    if (cuenta.passwordHash) {
      metodosAcceso.push('correo');
    }
    for (const identidad of identidades) {
      metodosAcceso.push(identidad.proveedor);
    }

    return {
      ...cuenta.toJSON(),
      metodosAcceso
    };
  }
}
