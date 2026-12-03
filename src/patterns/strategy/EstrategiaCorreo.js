import { ForbiddenError, UnauthorizedError } from '../../utils/appError.js';
import { verifyPassword } from '../../utils/crypto.js';
import { EstrategiaAutenticacion } from './EstrategiaAutenticacion.js';

/**
 * Patron Strategy: autenticacion por correo electronico y contraseña.
 */
export class EstrategiaCorreo extends EstrategiaAutenticacion {
  #cuentaRepository;

  constructor(cuentaRepository) {
    super();
    this.#cuentaRepository = cuentaRepository;
  }

  async autenticar({ correo, password }) {
    const cuenta = await this.#cuentaRepository.buscarPorCorreo(correo);

    if (!cuenta || !cuenta.passwordHash) {
      throw new UnauthorizedError('Credenciales invalidas');
    }

    const claveValida = await verifyPassword(password, cuenta.passwordHash);
    if (!claveValida) {
      throw new UnauthorizedError('Credenciales invalidas');
    }

    if (!cuenta.verificada) {
      throw new ForbiddenError(
        'La cuenta aun no ha sido verificada. Revisa tu correo o solicita un reenvio.'
      );
    }

    return cuenta;
  }
}
