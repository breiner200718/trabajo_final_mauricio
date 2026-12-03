/**
 * Formato unificado de perfil OAuth retornado por cualquier adaptador de proveedor.
 */
export class PerfilOAuthNormalizado {
  #proveedor;
  #proveedorUsuarioId;
  #correo;
  #nombre;

  constructor({ proveedor, proveedorUsuarioId, correo, nombre }) {
    this.#proveedor = proveedor;
    this.#proveedorUsuarioId = String(proveedorUsuarioId);
    this.#correo = correo ? String(correo).trim().toLowerCase() : null;
    this.#nombre = nombre ? String(nombre).trim() : 'Usuario';
  }

  get proveedor() {
    return this.#proveedor;
  }

  get proveedorUsuarioId() {
    return this.#proveedorUsuarioId;
  }

  get correo() {
    return this.#correo;
  }

  get nombre() {
    return this.#nombre;
  }
}
