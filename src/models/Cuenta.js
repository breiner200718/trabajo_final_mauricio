import { BadRequestError } from '../utils/appError.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Modelo de dominio Cuenta con encapsulamiento estricto (#campos privados).
 */
export class Cuenta {
  #id;
  #correo;
  #nombre;
  #passwordHash;
  #verificada;
  #creadoEn;
  #actualizadoEn;

  constructor({
    id = null,
    correo,
    nombre,
    passwordHash = null,
    verificada = false,
    creadoEn = null,
    actualizadoEn = null
  }) {
    this.#id = id;
    this.correo = correo;
    this.nombre = nombre;
    this.passwordHash = passwordHash;
    this.verificada = verificada;
    this.#creadoEn = creadoEn;
    this.#actualizadoEn = actualizadoEn;
  }

  get id() {
    return this.#id;
  }

  get correo() {
    return this.#correo;
  }

  set correo(valor) {
    if (typeof valor !== 'string') {
      throw new BadRequestError('Datos invalidos', ['correo: debe ser texto valido']);
    }
    const normalizado = valor.trim().toLowerCase();
    if (!normalizado || normalizado.length > 150 || !EMAIL_REGEX.test(normalizado)) {
      throw new BadRequestError('Datos invalidos', ['correo: formato invalido o supera 150 caracteres']);
    }
    this.#correo = normalizado;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    if (typeof valor !== 'string') {
      throw new BadRequestError('Datos invalidos', ['nombre: es obligatorio']);
    }
    const limpio = valor.trim();
    if (!limpio || limpio.length > 120) {
      throw new BadRequestError('Datos invalidos', ['nombre: obligatorio y maximo 120 caracteres']);
    }
    this.#nombre = limpio;
  }

  get passwordHash() {
    return this.#passwordHash;
  }

  set passwordHash(valor) {
    if (valor !== null && valor !== undefined && typeof valor !== 'string') {
      throw new BadRequestError('Datos invalidos', ['passwordHash: formato invalido']);
    }
    this.#passwordHash = valor ?? null;
  }

  get verificada() {
    return this.#verificada;
  }

  set verificada(valor) {
    this.#verificada = Boolean(valor);
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  get actualizadoEn() {
    return this.#actualizadoEn;
  }

  /**
   * Representacion publica segura: nunca incluye passwordHash ni secretos.
   */
  toJSON() {
    return {
      id: this.#id,
      correo: this.#correo,
      nombre: this.#nombre,
      verificada: this.#verificada,
      creadoEn: this.#creadoEn
    };
  }
}
