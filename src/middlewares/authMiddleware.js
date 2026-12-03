import { UnauthorizedError } from '../utils/appError.js';
import { verificarJwt } from '../utils/jwt.js';

export function authMiddleware(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedError('Token de autenticacion requerido en encabezado Bearer');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new UnauthorizedError('Token de autenticacion vacio');
    }

    const payload = verificarJwt(token);
    req.usuario = {
      id: Number(payload.id || payload.sub),
      correo: payload.correo,
      nombre: payload.nombre
    };
    req.authHeader = authHeader;
    return next();
  } catch (error) {
    return next(error);
  }
}
