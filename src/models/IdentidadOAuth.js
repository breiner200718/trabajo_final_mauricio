import { BadRequestError } from '../utils/appError.js';

const PROVEEDORES_PERMITIDOS = new Set(['google', 'facebook']);

/**
 * Modelo de dominio IdentidadOAuth con campos privados.
 */
export class IdentidadOAuth {
  #id;
  #cuentaId;
  #proveedor;
  #proveedorUsuarioId;
  #correoProveedor;
  #nombreProveedor;
  #creadoEn;

  constructor({
    id = null,
    cuentaId,
    proveedor,
    proveedorUsuarioId,
    correoProveedor = null,
    nombreProveedor = null,
    creadoEn = null
  }) {
    this.#id = id;
    this.cuentaId = cuentaId;
    this.proveedor = proveedor;
    this.proveedorUsuarioId = proveedorUsuarioId;
    this.#correoProveedor = correoProveedor;
    this.#nombreProveedor = nombreProveedor;
    this.#creadoEn = creadoEn;
  }

  get id() {
    return this.#id;
  }

  get cuentaId() {
    return this.#cuentaId;
  }

  set cuentaId(valor) {
    const num = Number(valor);
    if (!Number.isInteger(num) || num <= 0) {
      throw new BadRequestError('Datos invalidos', ['cuentaId: debe ser entero positivo']);
    }
    this.#cuentaId = num;
  }

  get proveedor() {
    return this.#proveedor;
  }

  set proveedor(valor) {
    if (!PROVEEDORES_PERMITIDOS.has(valor)) {
      throw new BadRequestError('Datos invalidos', ['proveedor: debe ser google o facebook']);
    }
    this.#proveedor = valor;
  }

  get proveedorUsuarioId() {
    return this.#proveedorUsuarioId;
  }

  set proveedorUsuarioId(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 150) {
      throw new BadRequestError('Datos invalidos', ['proveedorUsuarioId: es obligatorio']);
    }
    this.#proveedorUsuarioId = limpio;
  }

  get correoProveedor() {
    return this.#correoProveedor;
  }

  get nombreProveedor() {
    return this.#nombreProveedor;
  }

  get creadoEn() {
    return this.#creadoEn;
  }

  toJSON() {
    return {
      id: this.#id,
      cuentaId: this.#cuentaId,
      proveedor: this.#proveedor,
      correoProveedor: this.#correoProveedor,
      nombreProveedor: this.#nombreProveedor,
      creadoEn: this.#creadoEn
    };
  }
}
