import { getSql } from '../config/database.js';
import { Cuenta } from '../models/Cuenta.js';
import { ConflictError } from '../utils/appError.js';

function mapearCuenta(fila) {
  if (!fila) return null;
  return new Cuenta({
    id: fila.id,
    correo: fila.correo,
    nombre: fila.nombre,
    passwordHash: fila.password_hash,
    verificada: fila.verificada,
    creadoEn: fila.creado_en,
    actualizadoEn: fila.actualizado_en
  });
}

/**
 * Patron Repository: aisla todas las consultas SQL sobre authentication.cuentas.
 */
export class CuentaRepository {
  async buscarPorCorreo(correo) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      FROM authentication.cuentas
      WHERE correo = ${correo}
      LIMIT 1
    `;
    return mapearCuenta(filas[0]);
  }

  async buscarPorId(id) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      FROM authentication.cuentas
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapearCuenta(filas[0]);
  }

  async crear({ correo, nombre, passwordHash = null, verificada = false }) {
    const sql = getSql();
    try {
      const filas = await sql`
        INSERT INTO authentication.cuentas (correo, nombre, password_hash, verificada)
        VALUES (${correo}, ${nombre}, ${passwordHash}, ${verificada})
        RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
      `;
      return mapearCuenta(filas[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('El correo electronico ya esta registrado');
      }
      throw error;
    }
  }

  async marcarVerificada(cuentaId) {
    const sql = getSql();
    const filas = await sql`
      UPDATE authentication.cuentas
      SET verificada = TRUE, actualizado_en = NOW()
      WHERE id = ${cuentaId}
      RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
    `;
    return mapearCuenta(filas[0]);
  }

  /**
   * Si una cuenta no verificada se vincula por OAuth, anula su contraseña previa
   * para impedir apropiacion de un correo ajeno y la marca verificada.
   */
  async anularPasswordYVerificar(cuentaId) {
    const sql = getSql();
    const filas = await sql`
      UPDATE authentication.cuentas
      SET password_hash = NULL, verificada = TRUE, actualizado_en = NOW()
      WHERE id = ${cuentaId}
      RETURNING id, correo, nombre, password_hash, verificada, creado_en, actualizado_en
    `;
    return mapearCuenta(filas[0]);
  }
}
