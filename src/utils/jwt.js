import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from './appError.js';

export function verificarJwt(token) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET no esta configurada en las variables de entorno');
  }

  try {
    return jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      throw new UnauthorizedError('El token de sesion ha expirado');
    }
    throw new UnauthorizedError('Token de sesion invalido');
  }
}
