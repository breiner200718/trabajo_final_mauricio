import { BadRequestError } from '../../utils/appError.js';
import { PerfilOAuthNormalizado } from './PerfilOAuthNormalizado.js';

/**
 * Patron Adapter: convierte la respuesta de Google UserInfo a PerfilOAuthNormalizado.
 */
export class AdaptadorPerfilGoogle {
  adaptar(perfilGoogle) {
    if (!perfilGoogle || !perfilGoogle.sub) {
      throw new BadRequestError('Google no devolvio identificador de usuario');
    }
    if (!perfilGoogle.email) {
      throw new BadRequestError('Google no proporciono un correo electronico', ['email_faltante']);
    }

    return new PerfilOAuthNormalizado({
      proveedor: 'google',
      proveedorUsuarioId: perfilGoogle.sub,
      correo: perfilGoogle.email,
      nombre: perfilGoogle.name || perfilGoogle.given_name || perfilGoogle.email.split('@')[0]
    });
  }
}
