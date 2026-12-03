import { BadRequestError } from '../utils/appError.js';
import { esUrlHttpValida } from './RedSocial.js';

/**
 * Modelo de dominio PerfilSocial con encapsulamiento (#campos privados).
 */
export class PerfilSocial {
  #redSocialId;
  #usuarioId;
  #urlPerfil;
  #redSocialNombre;

  constructor({ redSocialId, usuarioId, urlPerfil, redSocialNombre = null }) {
    this.redSocialId = redSocialId;
    this.usuarioId = usuarioId;
    this.urlPerfil = urlPerfil;
    this.#redSocialNombre = redSocialNombre;
  }

  get redSocialId() {
    return this.#redSocialId;
  }

  set redSocialId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new BadRequestError('Datos invalidos', ['redSocialId: debe ser un entero positivo']);
    }
    this.#redSocialId = num;
  }

  get usuarioId() {
    return this.#usuarioId;
  }

  set usuarioId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new BadRequestError('Datos invalidos', ['usuarioId: debe ser un entero positivo']);
    }
    this.#usuarioId = num;
  }

  get urlPerfil() {
    return this.#urlPerfil;
  }

  set urlPerfil(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 255 || !esUrlHttpValida(limpio)) {
      throw new BadRequestError('Datos invalidos', [
        'urlPerfil: obligatoria, maximo 255 caracteres y debe iniciar por http:// o https://'
      ]);
    }
    this.#urlPerfil = limpio;
  }

  get redSocialNombre() {
    return this.#redSocialNombre;
  }

  toJSON() {
    return {
      redSocialId: this.#redSocialId,
      usuarioId: this.#usuarioId,
      ...(this.#redSocialNombre ? { redSocialNombre: this.#redSocialNombre } : {}),
      urlPerfil: this.#urlPerfil
    };
  }
}
