import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { UnauthorizedError } from './appError.js';

export function firmarJwt(cuenta) {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET no esta configurada en las variables de entorno');
  }

  const payload = {
    sub: String(cuenta.id),
    id: cuenta.id,
    correo: cuenta.correo,
    nombre: cuenta.nombre
  };

  return jwt.sign(payload, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.jwtExpiresIn
  });
}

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
