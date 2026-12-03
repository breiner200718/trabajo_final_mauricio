import { env } from '../../config/env.js';
import { BadRequestError, ExternalServiceError } from '../../utils/appError.js';
import { EstrategiaAutenticacion } from './EstrategiaAutenticacion.js';

/**
 * Patron Strategy: autenticacion mediante Facebook OAuth 2.0 (Authorization Code).
 */
export class EstrategiaFacebook extends EstrategiaAutenticacion {
  #adaptador;

  constructor(adaptador) {
    super();
    this.#adaptador = adaptador;
  }

  construirUrlAutorizacion(state) {
    if (!env.facebook.appId || !env.facebook.callbackUrl) {
      throw new ExternalServiceError('Credenciales de Facebook OAuth no configuradas en el servidor', 500);
    }

    const params = new URLSearchParams({
      client_id: env.facebook.appId,
      redirect_uri: env.facebook.callbackUrl,
      state,
      scope: 'email,public_profile',
      response_type: 'code'
    });

    return `https://www.facebook.com/v20.0/dialog/oauth?${params.toString()}`;
  }

  async autenticar({ code }) {
    if (!code) {
      throw new BadRequestError('Falta el codigo de autorizacion de Facebook');
    }

    if (!env.facebook.appId || !env.facebook.appSecret) {
      throw new ExternalServiceError('Credenciales de Facebook OAuth no configuradas en el servidor', 500);
    }

    const tokenUrl = new URL('https://graph.facebook.com/v20.0/oauth/access_token');
    tokenUrl.searchParams.set('client_id', env.facebook.appId);
    tokenUrl.searchParams.set('client_secret', env.facebook.appSecret);
    tokenUrl.searchParams.set('redirect_uri', env.facebook.callbackUrl);
    tokenUrl.searchParams.set('code', code);

    let tokenResponse;
    try {
      tokenResponse = await fetch(tokenUrl, { signal: AbortSignal.timeout(15000) });
    } catch (error) {
      throw new ExternalServiceError('No fue posible conectarse con Facebook OAuth', 502, [error.message]);
    }

    const tokenData = await tokenResponse.json().catch(() => ({}));
    if (!tokenResponse.ok || !tokenData.access_token) {
      throw new ExternalServiceError('Facebook rechazo el intercambio de codigo OAuth', 502, [
        tokenData.error?.message || 'token_error'
      ]);
    }

    const perfilUrl = new URL('https://graph.facebook.com/me');
    perfilUrl.searchParams.set('fields', 'id,name,email');
    perfilUrl.searchParams.set('access_token', tokenData.access_token);

    let perfilResponse;
    try {
      perfilResponse = await fetch(perfilUrl, { signal: AbortSignal.timeout(15000) });
    } catch (error) {
      throw new ExternalServiceError('No fue posible obtener el perfil de Facebook', 502, [error.message]);
    }

    const perfilRaw = await perfilResponse.json().catch(() => ({}));
    if (!perfilResponse.ok) {
      throw new ExternalServiceError('Facebook no devolvio el perfil del usuario', 502, [
        perfilRaw.error?.message || 'profile_error'
      ]);
    }

    return this.#adaptador.adaptar(perfilRaw);
  }
}
