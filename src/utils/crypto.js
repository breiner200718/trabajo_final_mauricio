import crypto from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(crypto.scrypt);
const KEY_LENGTH = 64;

/**
 * Genera hash seguro de contraseña usando scrypt con sal aleatoria de 16 bytes.
 */
export async function hashPassword(password) {
  const sal = crypto.randomBytes(16).toString('hex');
  const derivado = await scryptAsync(password, sal, KEY_LENGTH);
  return `${sal}:${Buffer.from(derivado).toString('hex')}`;
}

/**
 * Compara contraseña en texto plano contra el hash almacenado (salt:hash) en tiempo constante.
 */
export async function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string' || !storedHash.includes(':')) {
    return false;
  }
  const [sal, hashHex] = storedHash.split(':');
  if (!sal || !hashHex) return false;

  const esperado = Buffer.from(hashHex, 'hex');
  const derivado = Buffer.from(await scryptAsync(password, sal, KEY_LENGTH));

  if (esperado.length !== derivado.length) return false;
  return crypto.timingSafeEqual(esperado, derivado);
}

/**
 * Hash SHA-256 deterministico para codigos de un solo uso y parametro state OAuth.
 */
export function sha256(valor) {
  return crypto.createHash('sha256').update(String(valor)).digest('hex');
}

/**
 * Genera codigo numerico aleatorio de 6 digitos para verificacion de correo.
 */
export function generarCodigoVerificacion() {
  return String(crypto.randomInt(100000, 1000000));
}

/**
 * Genera token aleatorio criptograficamente seguro en formato hexadecimal.
 */
export function generarTokenAleatorio(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}
