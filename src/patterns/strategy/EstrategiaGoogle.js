import { env } from '../../config/env.js';
import { BadRequestError, ExternalServiceError } from '../../utils/appError.js';
import { EstrategiaAutenticacion } from './EstrategiaAutenticacion.js';

/**
 * Patron Strategy: autenticacion mediante Google OAuth 2.0 (Authorization Code).
 */
export class EstrategiaGoogle extends EstrategiaAutenticacion {
  #adaptador;

  constructor(adaptador) {
    super();
    this.#adaptador = adaptador;
  }

  construirUrlAutorizacion(state) {
    if (!env.google.clientId || !env.google.callbackUrl) {
      throw new ExternalServiceError('Credenciales de Google OAuth no configuradas en el servidor', 500);
    }

    const params = new URLSearchParams({
      client_id: env.google.clientId,
      redirect_uri: env.google.callbackUrl,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      access_type: 'online',
      prompt: 'select_account'
    });

    return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
  }

  async autenticar({ code }) {
    if (!code) {
      throw new BadRequestError('Falta el codigo de autorizacion de Google');
    }

    if (!env.google.clientId || !env.google.clientSecret) {
      throw new ExternalServiceError('Credenciales de Google OAuth no configuradas en el servidor', 500);
    }

    let tokenResponse;
    try {
      tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: env.google.clientId,
          client_secret: env.google.clientSecret,
          redirect_uri: env.google.callbackUrl,
          grant_type: 'authorization_code'
        }),
        signal: AbortSignal.timeout(15000)
      });
    } catch (error) {
      throw new ExternalServiceError('No fue posible conectarse con Google OAuth', 502, [error.message]);
    }

    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new ExternalServiceError('Google rechazo el intercambio de codigo OAuth', 502, [
        tokenData.error_description || tokenData.error || 'token_error'
      ]);
    }

    let perfilResponse;
    try {
      perfilResponse = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
        signal: AbortSignal.timeout(15000)
      });
    } catch (error) {
      throw new ExternalServiceError('No fue posible obtener el perfil de Google', 502, [error.message]);
    }

    const perfilRaw = await perfilResponse.json().catch(() => ({}));
    if (!perfilResponse.ok) {
      throw new ExternalServiceError('Google no devolvio el perfil del usuario', 502);
    }

    return this.#adaptador.adaptar(perfilRaw);
  }
}
