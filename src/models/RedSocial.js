import { BadRequestError } from '../utils/appError.js';

export function esUrlHttpValida(valor) {
  if (typeof valor !== 'string') return false;
  const limpio = valor.trim();
  if (!/^https?:\/\//i.test(limpio)) return false;
  try {
    const parsed = new URL(limpio);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Modelo de dominio RedSocial con encapsulamiento (#campos privados).
 */
export class RedSocial {
  #id;
  #nombre;
  #urlBase;

  constructor({ id = null, nombre, urlBase = null }) {
    this.#id = id;
    this.nombre = nombre;
    this.urlBase = urlBase;
  }

  get id() {
    return this.#id;
  }

  get nombre() {
    return this.#nombre;
  }

  set nombre(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 60) {
      throw new BadRequestError('Datos invalidos', ['nombre: obligatorio y maximo 60 caracteres']);
    }
    this.#nombre = limpio;
  }

  get urlBase() {
    return this.#urlBase;
  }

  set urlBase(valor) {
    if (valor === null || valor === undefined || String(valor).trim() === '') {
      this.#urlBase = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 200 || !esUrlHttpValida(limpio)) {
      throw new BadRequestError('Datos invalidos', [
        'urlBase: debe iniciar por http:// o https:// y tener maximo 200 caracteres'
      ]);
    }
    this.#urlBase = limpio;
  }

  toJSON() {
    return {
      id: this.#id,
      nombre: this.#nombre,
      urlBase: this.#urlBase
    };
  }
}
