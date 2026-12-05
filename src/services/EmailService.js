import emailjs from '@emailjs/nodejs';
import { env } from '../config/env.js';
import { logger } from '../utils/logger.js';

/**
 * Servicio de envio de correos de verificacion mediante @emailjs/nodejs desde el backend.
 */
export class EmailService {
  estaConfigurado() {
    return Boolean(
      env.emailjs.serviceId &&
        env.emailjs.templateId &&
        env.emailjs.publicKey &&
        env.emailjs.privateKey
    );
  }

  async enviarCodigoVerificacion({ correo, nombre, codigo, expiraMinutos }) {
    if (!this.estaConfigurado()) {
      throw new Error('Variables de entorno de EmailJS incompletas en el servidor');
    }

    const templateParams = {
      to_email: correo,
      email: correo,
      to_name: nombre,
      name: nombre,
      codigo,
      code: codigo,
      expira_minutos: String(expiraMinutos)
    };

    try {
      const respuesta = await emailjs.send(
        env.emailjs.serviceId,
        env.emailjs.templateId,
        templateParams,
        {
          publicKey: env.emailjs.publicKey,
          privateKey: env.emailjs.privateKey
        }
      );

      logger.info('Correo de verificacion enviado via EmailJS', {
        correo,
        status: respuesta.status
      });

      return { enviado: true, status: respuesta.status };
    } catch (err) {
      const detalle =
        err?.text || err?.message || (typeof err === 'string' ? err : 'Error desconocido de EmailJS');
      const codigoEstado = err?.status ? ` (${err.status})` : '';
      throw new Error(`EmailJS${codigoEstado}: ${detalle}`);
    }
  }
}
