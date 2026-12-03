import { UnauthorizedError, UpstreamServiceError } from '../../utils/appError.js';
import { logger } from '../../utils/logger.js';

/**
 * Componente base para peticiones HTTP JSON entre microservicios.
 */
export class ClienteHttpBase {
  #timeoutMs;

  constructor(timeoutMs = 25000) {
    this.#timeoutMs = timeoutMs;
  }

  async obtenerJson(url, headers = {}) {
    let respuesta;
    try {
      respuesta = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          ...headers
        },
        signal: AbortSignal.timeout(this.#timeoutMs)
      });
    } catch (error) {
      throw new UpstreamServiceError(
        'El servicio de gestion de personal no responde',
        503,
        [error.message]
      );
    }

    if (respuesta.status === 401) {
      throw new UnauthorizedError('Token rechazado por el servicio de gestion de personal');
    }

    if (!respuesta.ok) {
      throw new UpstreamServiceError(
        `El servicio de gestion de personal respondio con estado ${respuesta.status}`,
        502
      );
    }

    return respuesta.json();
  }
}

/**
 * Patron Decorator: agrega reintentos ante fallos transitorios/cold-start
 * y medicion de latencia al cliente HTTP base.
 */
export class ClienteHttpConReintentosDecorator {
  #cliente;
  #maxReintentos;
  #esperaBaseMs;

  constructor(cliente, { maxReintentos = 2, esperaBaseMs = 1000 } = {}) {
    this.#cliente = cliente;
    this.#maxReintentos = maxReintentos;
    this.#esperaBaseMs = esperaBaseMs;
  }

  async obtenerJson(url, headers = {}) {
    let ultimoError = null;

    for (let intento = 0; intento <= this.#maxReintentos; intento++) {
      const inicio = Date.now();
      try {
        const datos = await this.#cliente.obtenerJson(url, headers);
        logger.info('Consulta entre servicios completada', {
          url,
          intento: intento + 1,
          duracionMs: Date.now() - inicio
        });
        return datos;
      } catch (error) {
        ultimoError = error;
        const duracionMs = Date.now() - inicio;

        // No reintentar si el token es invalido (401)
        if (error instanceof UnauthorizedError) {
          throw error;
        }

        logger.warn('Fallo en consulta al servicio de gestion', {
          url,
          intento: intento + 1,
          duracionMs,
          error: error.message
        });

        if (intento < this.#maxReintentos) {
          await new Promise((resolve) =>
            setTimeout(resolve, this.#esperaBaseMs * (intento + 1))
          );
        }
      }
    }

    throw ultimoError;
  }
}
