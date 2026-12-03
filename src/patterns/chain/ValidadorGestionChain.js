import { BadRequestError } from '../../utils/appError.js';
import { esFechaRealNoFutura } from '../../models/Usuario.js';
import { TIPOS_TELEFONO_PERMITIDOS } from '../../models/Telefono.js';
import { esUrlHttpValida } from '../../models/RedSocial.js';

/**
 * Patron Chain of Responsibility: validaciones por eslabones para gestion de personal.
 */
class ManejadorValidacion {
  #siguiente = null;

  establecerSiguiente(manejador) {
    this.#siguiente = manejador;
    return manejador;
  }

  manejar(datos) {
    const errores = this.validar(datos);
    if (errores.length > 0) {
      throw new BadRequestError('Datos de entrada invalidos', errores);
    }
    if (this.#siguiente) {
      return this.#siguiente.manejar(datos);
    }
    return datos;
  }

  // eslint-disable-next-line no-unused-vars
  validar(datos) {
    return [];
  }
}

class NormalizadorAliasCampos extends ManejadorValidacion {
  #mapaAlias;

  constructor(mapaAlias) {
    super();
    this.#mapaAlias = mapaAlias;
  }

  validar(datos) {
    if (!datos || typeof datos !== 'object') {
      return ['El cuerpo de la peticion debe ser un objeto JSON'];
    }
    for (const [alias, destino] of Object.entries(this.#mapaAlias)) {
      if (datos[destino] === undefined && datos[alias] !== undefined) {
        datos[destino] = datos[alias];
      }
    }
    return [];
  }
}

class ValidadorCamposObligatorios extends ManejadorValidacion {
  #campos;

  constructor(campos) {
    super();
    this.#campos = campos;
  }

  validar(datos) {
    const errores = [];
    for (const campo of this.#campos) {
      const valor = datos[campo];
      if (valor === undefined || valor === null || String(valor).trim() === '') {
        errores.push(`${campo}: es obligatorio`);
      }
    }
    return errores;
  }
}

class ValidadorPersona extends ManejadorValidacion {
  validar(datos) {
    const errores = [];
    const textos = [
      ['primerNombre', 60, true],
      ['segundoNombre', 60, false],
      ['primerApellido', 60, true],
      ['segundoApellido', 60, false],
      ['ciudad', 100, true]
    ];

    for (const [campo, maxLen, obligatorio] of textos) {
      const val = datos[campo];
      if (val === undefined || val === null || String(val).trim() === '') {
        if (obligatorio) errores.push(`${campo}: es obligatorio`);
        continue;
      }
      if (typeof val !== 'string' || val.trim().length > maxLen) {
        errores.push(`${campo}: debe ser texto de maximo ${maxLen} caracteres`);
      } else {
        datos[campo] = val.trim();
      }
    }

    if (!esFechaRealNoFutura(String(datos.fechaNacimiento || '').trim())) {
      errores.push('fechaNacimiento: debe ser una fecha real (AAAA-MM-DD) y no futura');
    } else {
      datos.fechaNacimiento = String(datos.fechaNacimiento).trim();
    }

    // Ignorar siempre campos calculados o de control enviados por el cliente
    delete datos.edad;
    delete datos.estado;

    return errores;
  }
}

class ValidadorTelefono extends ManejadorValidacion {
  validar(datos) {
    const errores = [];
    const usuarioId = Number(datos.usuarioId);
    if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
      errores.push('usuarioId: debe ser un entero positivo');
    } else {
      datos.usuarioId = usuarioId;
    }

    const numero = typeof datos.numero === 'string' ? datos.numero.trim() : '';
    if (!/^\+?\d{7,15}$/.test(numero)) {
      errores.push('numero: debe tener entre 7 y 15 digitos (admite + inicial)');
    } else {
      datos.numero = numero;
    }

    if (!TIPOS_TELEFONO_PERMITIDOS.includes(datos.tipo)) {
      errores.push(`tipo: debe ser uno de ${TIPOS_TELEFONO_PERMITIDOS.join(', ')}`);
    }

    if (datos.activo !== undefined && typeof datos.activo !== 'boolean') {
      errores.push('activo: debe ser booleano (true o false)');
    } else if (datos.activo === undefined) {
      datos.activo = true;
    }

    return errores;
  }
}

class ValidadorRedSocial extends ManejadorValidacion {
  validar(datos) {
    const errores = [];
    const nombre = typeof datos.nombre === 'string' ? datos.nombre.trim() : '';
    if (!nombre || nombre.length > 60) {
      errores.push('nombre: obligatorio y maximo 60 caracteres');
    } else {
      datos.nombre = nombre;
    }

    if (datos.urlBase !== undefined && datos.urlBase !== null && String(datos.urlBase).trim() !== '') {
      const url = String(datos.urlBase).trim();
      if (url.length > 200 || !esUrlHttpValida(url)) {
        errores.push('urlBase: debe iniciar por http:// o https:// y tener maximo 200 caracteres');
      } else {
        datos.urlBase = url;
      }
    } else {
      datos.urlBase = null;
    }

    return errores;
  }
}

class ValidadorPerfilSocial extends ManejadorValidacion {
  #exigirIdsBody;

  constructor(exigirIdsBody = true) {
    super();
    this.#exigirIdsBody = exigirIdsBody;
  }

  validar(datos) {
    const errores = [];

    if (this.#exigirIdsBody) {
      const usuarioId = Number(datos.usuarioId);
      if (!Number.isInteger(usuarioId) || usuarioId <= 0) {
        errores.push('usuarioId: debe ser un entero positivo');
      } else {
        datos.usuarioId = usuarioId;
      }

      const redSocialId = Number(datos.redSocialId);
      if (!Number.isInteger(redSocialId) || redSocialId <= 0) {
        errores.push('redSocialId: debe ser un entero positivo');
      } else {
        datos.redSocialId = redSocialId;
      }
    }

    const urlPerfil = typeof datos.urlPerfil === 'string' ? datos.urlPerfil.trim() : '';
    if (!urlPerfil || urlPerfil.length > 255 || !esUrlHttpValida(urlPerfil)) {
      errores.push('urlPerfil: obligatoria, maximo 255 caracteres y debe iniciar por http:// o https://');
    } else {
      datos.urlPerfil = urlPerfil;
    }

    return errores;
  }
}

export function validarIdPositivo(valor, nombreCampo = 'id') {
  const texto = String(valor ?? '').trim();
  if (!/^\d+$/.test(texto)) {
    throw new BadRequestError('Identificador invalido', [
      `${nombreCampo}: debe ser un numero entero positivo`
    ]);
  }
  const num = Number(texto);
  if (!Number.isSafeInteger(num) || num <= 0) {
    throw new BadRequestError('Identificador invalido', [
      `${nombreCampo}: debe ser un numero entero positivo`
    ]);
  }
  return num;
}

export function crearCadenaValidacionPersona() {
  const c1 = new NormalizadorAliasCampos({
    primer_nombre: 'primerNombre',
    segundo_nombre: 'segundoNombre',
    primer_apellido: 'primerApellido',
    segundo_apellido: 'segundoApellido',
    fecha_nacimiento: 'fechaNacimiento'
  });
  const c2 = new ValidadorCamposObligatorios([
    'primerNombre',
    'primerApellido',
    'fechaNacimiento',
    'ciudad'
  ]);
  const c3 = new ValidadorPersona();
  c1.establecerSiguiente(c2).establecerSiguiente(c3);
  return c1;
}

export function crearCadenaValidacionTelefono() {
  const c1 = new NormalizadorAliasCampos({ usuario_id: 'usuarioId' });
  const c2 = new ValidadorCamposObligatorios(['usuarioId', 'numero', 'tipo']);
  const c3 = new ValidadorTelefono();
  c1.establecerSiguiente(c2).establecerSiguiente(c3);
  return c1;
}

export function crearCadenaValidacionRedSocial() {
  const c1 = new NormalizadorAliasCampos({ url_base: 'urlBase' });
  const c2 = new ValidadorCamposObligatorios(['nombre']);
  const c3 = new ValidadorRedSocial();
  c1.establecerSiguiente(c2).establecerSiguiente(c3);
  return c1;
}

export function crearCadenaValidacionPerfilSocial(exigirIdsBody = true) {
  const c1 = new NormalizadorAliasCampos({
    usuario_id: 'usuarioId',
    red_social_id: 'redSocialId',
    url_perfil: 'urlPerfil'
  });
  const campos = exigirIdsBody ? ['usuarioId', 'redSocialId', 'urlPerfil'] : ['urlPerfil'];
  const c2 = new ValidadorCamposObligatorios(campos);
  const c3 = new ValidadorPerfilSocial(exigirIdsBody);
  c1.establecerSiguiente(c2).establecerSiguiente(c3);
  return c1;
}
