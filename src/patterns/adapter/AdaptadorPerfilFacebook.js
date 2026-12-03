import { BadRequestError } from '../../utils/appError.js';
import { PerfilOAuthNormalizado } from './PerfilOAuthNormalizado.js';

/**
 * Patron Adapter: convierte la respuesta de Facebook Graph API a PerfilOAuthNormalizado.
 */
export class AdaptadorPerfilFacebook {
  adaptar(perfilFacebook) {
    if (!perfilFacebook || !perfilFacebook.id) {
      throw new BadRequestError('Facebook no devolvio identificador de usuario');
    }
    if (!perfilFacebook.email) {
      throw new BadRequestError(
        'Facebook no proporciono un correo electronico. Verifica los permisos de correo de tu cuenta.',
        ['email_faltante']
      );
    }

    return new PerfilOAuthNormalizado({
      proveedor: 'facebook',
      proveedorUsuarioId: perfilFacebook.id,
      correo: perfilFacebook.email,
      nombre: perfilFacebook.name || perfilFacebook.email.split('@')[0]
    });
  }
}
