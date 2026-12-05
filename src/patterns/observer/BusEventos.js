import { logger } from '../../utils/logger.js';

/**
 * Patron Observer (Sujeto): administra suscripciones y publica eventos de dominio.
 */
export class BusEventos {
  #suscriptores = new Map();

  suscribir(nombreEvento, observador) {
    if (!this.#suscriptores.has(nombreEvento)) {
      this.#suscriptores.set(nombreEvento, []);
    }
    this.#suscriptores.get(nombreEvento).push(observador);
  }

  /**
   * Notifica a todos los observadores registrados para un evento y retorna sus resultados.
   */
  async publicar(nombreEvento, datos) {
    const lista = this.#suscriptores.get(nombreEvento) || [];
    const resultados = [];

    for (const observador of lista) {
      try {
        const resultado = await observador.actualizar(nombreEvento, datos);
        resultados.push({ observador: observador.constructor.name, ok: true, resultado });
      } catch (error) {
        const mensajeError = error?.message || error?.text || String(error);
        logger.error(`Error en observador para evento ${nombreEvento}`, {
          observador: observador.constructor.name,
          detalle: mensajeError
        });
        resultados.push({
          observador: observador.constructor.name,
          ok: false,
          error: mensajeError
        });
      }
    }

    return resultados;
  }
}
