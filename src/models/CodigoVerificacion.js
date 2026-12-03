/**
 * Modelo de dominio CodigoVerificacion con campos privados.
 */
export class CodigoVerificacion {
  #id;
  #cuentaId;
  #codigoHash;
  #intentos;
  #usado;
  #expiraEn;
  #creadoEn;

  constructor({
    id = null,
    cuentaId,
    codigoHash,
    intentos = 0,
    usado = false,
    expiraEn,
    creadoEn = null
  }) {
    this.#id = id;
    this.#cuentaId = cuentaId;
    this.#codigoHash = codigoHash;
    this.#intentos = Number(intentos) || 0;
    this.#usado = Boolean(usado);
    this.#expiraEn = new Date(expiraEn);
    this.#creadoEn = creadoEn ? new Date(creadoEn) : null;
  }

  get id() {
    return this.#id;
  }

  get cuentaId() {
    return this.#cuentaId;
  }

  get codigoHash() {
    return this.#codigoHash;
  }

  get intentos() {
    return this.#intentos;
  }

  get usado() {
    return this.#usado;
  }

  get expiraEn() {
    return this.#expiraEn;
  }

  estaVencido(ahora = new Date()) {
    return this.#expiraEn.getTime() <= ahora.getTime();
  }

  excedioIntentos(maxIntentos = 5) {
    return this.#intentos >= maxIntentos;
  }
}
