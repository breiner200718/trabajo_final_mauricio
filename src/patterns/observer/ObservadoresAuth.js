import { logger } from '../../utils/logger.js';

/**
 * Patron Observer: escucha eventos de registro/reenvio y envia el correo via EmailService.
 */
export class ObservadorCorreoVerificacion {
  #emailService;

  constructor(emailService) {
    this.#emailService = emailService;
  }

  async actualizar(nombreEvento, datos) {
    if (nombreEvento !== 'CUENTA_REGISTRADA' && nombreEvento !== 'VERIFICACION_REENVIADA') {
      return null;
    }

    const { correo, nombre, codigo, expiraMinutos } = datos;
    return this.#emailService.enviarCodigoVerificacion({
      correo,
      nombre,
      codigo,
      expiraMinutos
    });
  }
}

/**
 * Patron Observer: registra trazas de auditoria sin datos sensibles.
 */
export class ObservadorAuditoria {
  async actualizar(nombreEvento, datos) {
    logger.info(`Evento de dominio: ${nombreEvento}`, {
      cuentaId: datos?.cuentaId || null,
      correo: datos?.correo || null,
      proveedor: datos?.proveedor || 'correo'
    });
    return true;
  }
}
