/**
 * Patron Singleton para registro estructurado de eventos y errores en servidor.
 */
class Logger {
  static #instancia = null;

  constructor() {
    if (Logger.#instancia) {
      return Logger.#instancia;
    }
    Logger.#instancia = this;
  }

  static obtenerInstancia() {
    if (!Logger.#instancia) {
      Logger.#instancia = new Logger();
    }
    return Logger.#instancia;
  }

  #formatear(nivel, mensaje, contexto = undefined) {
    const entrada = {
      marcaTiempo: new Date().toISOString(),
      servicio: 'srv-autenticacion',
      nivel,
      mensaje
    };
    if (contexto !== undefined) {
      entrada.contexto = contexto;
    }
    return JSON.stringify(entrada);
  }

  info(mensaje, contexto) {
    console.log(this.#formatear('INFO', mensaje, contexto));
  }

  warn(mensaje, contexto) {
    console.warn(this.#formatear('WARN', mensaje, contexto));
  }

  error(mensaje, contexto) {
    console.error(this.#formatear('ERROR', mensaje, contexto));
  }
}

export const logger = Logger.obtenerInstancia();
export { Logger };
