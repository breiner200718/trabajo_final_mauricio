import { BadRequestError } from '../utils/appError.js';

/**
 * Modelo de dominio ReportePersonaItem con campos privados (#).
 */
export class ReportePersonaItem {
  #id;
  #nombreCompleto;
  #fechaNacimiento;
  #edad;
  #ciudad;
  #telefonos;
  #perfilesSociales;

  constructor({
    id,
    nombreCompleto,
    fechaNacimiento,
    edad,
    ciudad,
    telefonos = [],
    perfilesSociales = []
  }) {
    this.#id = id;
    this.nombreCompleto = nombreCompleto;
    this.#fechaNacimiento = String(fechaNacimiento || '').slice(0, 10);
    this.#edad = Number(edad) || 0;
    this.ciudad = ciudad;
    this.#telefonos = Array.isArray(telefonos) ? telefonos : [];
    this.#perfilesSociales = Array.isArray(perfilesSociales) ? perfilesSociales : [];
  }

  get id() {
    return this.#id;
  }

  get nombreCompleto() {
    return this.#nombreCompleto;
  }

  set nombreCompleto(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio) {
      throw new BadRequestError('Datos incompletos para construir el reporte', ['nombreCompleto']);
    }
    this.#nombreCompleto = limpio;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  get edad() {
    return this.#edad;
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(valor) {
    this.#ciudad = typeof valor === 'string' && valor.trim() ? valor.trim() : 'Sin especificar';
  }

  get telefonos() {
    return this.#telefonos;
  }

  get perfilesSociales() {
    return this.#perfilesSociales;
  }
}

/**
 * Modelo de dominio DatosReportePersonal con campos privados (#).
 */
export class DatosReportePersonal {
  #titulo;
  #fechaGeneracion;
  #solicitadoPor;
  #personas;

  constructor({ titulo, fechaGeneracion = new Date(), solicitadoPor, personas = [] }) {
    this.#titulo = titulo || 'Reporte General de Personal';
    this.#fechaGeneracion = fechaGeneracion instanceof Date ? fechaGeneracion : new Date(fechaGeneracion);
    this.solicitadoPor = solicitadoPor;
    this.#personas = Array.isArray(personas) ? personas : [];
  }

  get titulo() {
    return this.#titulo;
  }

  get fechaGeneracion() {
    return this.#fechaGeneracion;
  }

  get solicitadoPor() {
    return this.#solicitadoPor;
  }

  set solicitadoPor(valor) {
    this.#solicitadoPor = typeof valor === 'string' && valor.trim() ? valor.trim() : 'Desconocido';
  }

  get personas() {
    return this.#personas;
  }

  get totalPersonas() {
    return this.#personas.length;
  }
}
