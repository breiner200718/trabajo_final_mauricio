import { BadRequestError } from '../utils/appError.js';

export function esFechaRealNoFutura(fechaStr) {
  if (typeof fechaStr !== 'string') return false;
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(fechaStr.trim());
  if (!match) return false;

  const anio = Number(match[1]);
  const mes = Number(match[2]);
  const dia = Number(match[3]);

  const fecha = new Date(Date.UTC(anio, mes - 1, dia));
  if (
    fecha.getUTCFullYear() !== anio ||
    fecha.getUTCMonth() + 1 !== mes ||
    fecha.getUTCDate() !== dia
  ) {
    return false;
  }

  const hoy = new Date();
  const hoyUtc = Date.UTC(hoy.getUTCFullYear(), hoy.getUTCMonth(), hoy.getUTCDate());
  return fecha.getTime() <= hoyUtc;
}

export function calcularEdadDesdeFecha(fechaStr) {
  const [anio, mes, dia] = fechaStr.split('-').map(Number);
  const hoy = new Date();
  const hoyAnio = hoy.getUTCFullYear();
  const hoyMes = hoy.getUTCMonth() + 1;
  const hoyDia = hoy.getUTCDate();

  let edad = hoyAnio - anio;
  if (hoyMes < mes || (hoyMes === mes && hoyDia < dia)) {
    edad -= 1;
  }
  return Math.max(0, edad);
}

function normalizarFechaISO(valor) {
  if (valor instanceof Date) {
    return valor.toISOString().slice(0, 10);
  }
  if (typeof valor === 'string') {
    return valor.trim().slice(0, 10);
  }
  return '';
}

/**
 * Modelo de dominio Usuario (persona) con encapsulamiento (#campos privados) y calculo de edad.
 */
export class Usuario {
  #id;
  #primerNombre;
  #segundoNombre;
  #primerApellido;
  #segundoApellido;
  #fechaNacimiento;
  #ciudad;
  #estado;
  #telefonos = [];
  #perfilesSociales = [];

  constructor({
    id = null,
    primerNombre,
    segundoNombre = null,
    primerApellido,
    segundoApellido = null,
    fechaNacimiento,
    ciudad,
    estado = 1,
    telefonos = [],
    perfilesSociales = []
  }) {
    this.#id = id;
    this.primerNombre = primerNombre;
    this.segundoNombre = segundoNombre;
    this.primerApellido = primerApellido;
    this.segundoApellido = segundoApellido;
    this.fechaNacimiento = fechaNacimiento;
    this.ciudad = ciudad;
    this.#estado = estado === 0 ? 0 : 1;
    this.#telefonos = Array.isArray(telefonos) ? telefonos : [];
    this.#perfilesSociales = Array.isArray(perfilesSociales) ? perfilesSociales : [];
  }

  get id() {
    return this.#id;
  }

  get primerNombre() {
    return this.#primerNombre;
  }

  set primerNombre(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 60) {
      throw new BadRequestError('Datos invalidos', ['primerNombre: obligatorio y maximo 60 caracteres']);
    }
    this.#primerNombre = limpio;
  }

  get segundoNombre() {
    return this.#segundoNombre;
  }

  set segundoNombre(valor) {
    if (valor === null || valor === undefined || String(valor).trim() === '') {
      this.#segundoNombre = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 60) {
      throw new BadRequestError('Datos invalidos', ['segundoNombre: maximo 60 caracteres']);
    }
    this.#segundoNombre = limpio;
  }

  get primerApellido() {
    return this.#primerApellido;
  }

  set primerApellido(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 60) {
      throw new BadRequestError('Datos invalidos', ['primerApellido: obligatorio y maximo 60 caracteres']);
    }
    this.#primerApellido = limpio;
  }

  get segundoApellido() {
    return this.#segundoApellido;
  }

  set segundoApellido(valor) {
    if (valor === null || valor === undefined || String(valor).trim() === '') {
      this.#segundoApellido = null;
      return;
    }
    const limpio = String(valor).trim();
    if (limpio.length > 60) {
      throw new BadRequestError('Datos invalidos', ['segundoApellido: maximo 60 caracteres']);
    }
    this.#segundoApellido = limpio;
  }

  get fechaNacimiento() {
    return this.#fechaNacimiento;
  }

  set fechaNacimiento(valor) {
    const iso = normalizarFechaISO(valor);
    if (!esFechaRealNoFutura(iso)) {
      throw new BadRequestError('Datos invalidos', [
        'fechaNacimiento: debe ser una fecha real (AAAA-MM-DD) y no futura'
      ]);
    }
    this.#fechaNacimiento = iso;
  }

  get ciudad() {
    return this.#ciudad;
  }

  set ciudad(valor) {
    const limpio = typeof valor === 'string' ? valor.trim() : '';
    if (!limpio || limpio.length > 100) {
      throw new BadRequestError('Datos invalidos', ['ciudad: obligatoria y maximo 100 caracteres']);
    }
    this.#ciudad = limpio;
  }

  get estado() {
    return this.#estado;
  }

  get edad() {
    return calcularEdadDesdeFecha(this.#fechaNacimiento);
  }

  get nombreCompleto() {
    return [
      this.#primerNombre,
      this.#segundoNombre,
      this.#primerApellido,
      this.#segundoApellido
    ]
      .filter(Boolean)
      .join(' ');
  }

  get telefonos() {
    return this.#telefonos;
  }

  get perfilesSociales() {
    return this.#perfilesSociales;
  }

  toJSON() {
    return {
      id: this.#id,
      primerNombre: this.#primerNombre,
      segundoNombre: this.#segundoNombre,
      primerApellido: this.#primerApellido,
      segundoApellido: this.#segundoApellido,
      nombreCompleto: this.nombreCompleto,
      fechaNacimiento: this.#fechaNacimiento,
      edad: this.edad,
      ciudad: this.#ciudad,
      estado: this.#estado,
      telefonos: this.#telefonos,
      perfilesSociales: this.#perfilesSociales
    };
  }
}
