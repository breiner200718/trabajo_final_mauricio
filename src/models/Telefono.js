import { BadRequestError } from '../utils/appError.js';

export const TIPOS_TELEFONO_PERMITIDOS = ['Celular', 'Fijo', 'Trabajo', 'Otro'];
const TELEFONO_REGEX = /^\+?\d{7,15}$/;

/**
 * Modelo de dominio Telefono con encapsulamiento (#campos privados).
 */
export class Telefono {
  #id;
  #usuarioId;
  #numero;
  #tipo;
  #activo;

  constructor({ id = null, usuarioId, numero, tipo, activo = true }) {
    this.#id = id;
    this.usuarioId = usuarioId;
    this.numero = numero;
    this.tipo = tipo;
    this.activo = activo;
  }

  get id() {
    return this.#id;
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

  get numero() {
    return this.#numero;
  }

  set numero(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!TELEFONO_REGEX.test(limpio)) {
      throw new BadRequestError('Datos invalidos', [
        'numero: debe tener entre 7 y 15 digitos (puede iniciar con +)'
      ]);
    }
    this.#numero = limpio;
  }

  get tipo() {
    return this.#tipo;
  }

  set tipo(valor) {
    if (!TIPOS_TELEFONO_PERMITIDOS.includes(valor)) {
      throw new BadRequestError('Datos invalidos', [
        `tipo: debe ser uno de ${TIPOS_TELEFONO_PERMITIDOS.join(', ')}`
      ]);
    }
    this.#tipo = valor;
  }

  get activo() {
    return this.#activo;
  }

  set activo(valor) {
    if (typeof valor !== 'boolean') {
      throw new BadRequestError('Datos invalidos', ['activo: debe ser booleano (true o false)']);
    }
    this.#activo = valor;
  }

  toJSON() {
    return {
      id: this.#id,
      usuarioId: this.#usuarioId,
      numero: this.#numero,
      tipo: this.#tipo,
      activo: this.#activo
    };
  }
}
