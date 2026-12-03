import { BadRequestError } from '../../utils/appError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MAYUSCULA = /[A-ZÁÉÍÓÚÑ]/;
const PASSWORD_MINUSCULA = /[a-záéíóúñ]/;
const PASSWORD_NUMERO = /[0-9]/;

/**
 * Patron Chain of Responsibility: eslabon base de validacion.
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

class ValidadorCamposObligatorios extends ManejadorValidacion {
  #campos;

  constructor(campos) {
    super();
    this.#campos = campos;
  }

  validar(datos) {
    const errores = [];
    for (const campo of this.#campos) {
      const valor = datos?.[campo];
      if (valor === undefined || valor === null || String(valor).trim() === '') {
        errores.push(`${campo}: es obligatorio`);
      }
    }
    return errores;
  }
}

class ValidadorCorreo extends ManejadorValidacion {
  validar(datos) {
    if (datos?.correo === undefined) return [];
    const correo = String(datos.correo).trim().toLowerCase();
    if (!EMAIL_REGEX.test(correo) || correo.length > 150) {
      return ['correo: debe ser un correo valido de maximo 150 caracteres'];
    }
    datos.correo = correo;
    return [];
  }
}

class ValidadorNombre extends ManejadorValidacion {
  validar(datos) {
    if (datos?.nombre === undefined) return [];
    const nombre = String(datos.nombre).trim();
    if (nombre.length < 2 || nombre.length > 120) {
      return ['nombre: debe tener entre 2 y 120 caracteres'];
    }
    datos.nombre = nombre;
    return [];
  }
}

class ValidadorPasswordFuerte extends ManejadorValidacion {
  validar(datos) {
    const password = String(datos?.password || '');
    const errores = [];
    if (password.length < 8) {
      errores.push('password: debe tener minimo 8 caracteres');
    }
    if (!PASSWORD_MAYUSCULA.test(password)) {
      errores.push('password: debe incluir al menos una letra mayuscula');
    }
    if (!PASSWORD_MINUSCULA.test(password)) {
      errores.push('password: debe incluir al menos una letra minuscula');
    }
    if (!PASSWORD_NUMERO.test(password)) {
      errores.push('password: debe incluir al menos un numero');
    }
    return errores;
  }
}

class ValidadorCodigoVerificacion extends ManejadorValidacion {
  validar(datos) {
    const codigo = String(datos?.codigo || '').trim();
    if (!/^\d{6}$/.test(codigo)) {
      return ['codigo: debe ser un codigo numerico de 6 digitos'];
    }
    datos.codigo = codigo;
    return [];
  }
}

export function crearCadenaValidacionRegistro() {
  const c1 = new ValidadorCamposObligatorios(['correo', 'password', 'nombre']);
  const c2 = new ValidadorCorreo();
  const c3 = new ValidadorNombre();
  const c4 = new ValidadorPasswordFuerte();
  c1.establecerSiguiente(c2).establecerSiguiente(c3).establecerSiguiente(c4);
  return c1;
}

export function crearCadenaValidacionLogin() {
  const c1 = new ValidadorCamposObligatorios(['correo', 'password']);
  const c2 = new ValidadorCorreo();
  c1.establecerSiguiente(c2);
  return c1;
}

export function crearCadenaValidacionVerificar() {
  const c1 = new ValidadorCamposObligatorios(['correo', 'codigo']);
  const c2 = new ValidadorCorreo();
  const c3 = new ValidadorCodigoVerificacion();
  c1.establecerSiguiente(c2).establecerSiguiente(c3);
  return c1;
}

export function crearCadenaValidacionReenvio() {
  const c1 = new ValidadorCamposObligatorios(['correo']);
  const c2 = new ValidadorCorreo();
  c1.establecerSiguiente(c2);
  return c1;
}
