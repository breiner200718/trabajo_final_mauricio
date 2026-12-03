import { getSql } from '../config/database.js';
import { CodigoVerificacion } from '../models/CodigoVerificacion.js';

function mapearCodigo(fila) {
  if (!fila) return null;
  return new CodigoVerificacion({
    id: fila.id,
    cuentaId: fila.cuenta_id,
    codigoHash: fila.codigo_hash,
    intentos: fila.intentos,
    usado: fila.usado,
    expiraEn: fila.expira_en,
    creadoEn: fila.creado_en
  });
}

/**
 * Patron Repository: gestiona codigos de verificacion de correo en PostgreSQL.
 */
export class VerificacionRepository {
  async invalidarPendientes(cuentaId) {
    const sql = getSql();
    await sql`
      UPDATE authentication.codigos_verificacion
      SET usado = TRUE
      WHERE cuenta_id = ${cuentaId} AND usado = FALSE
    `;
  }

  async crear({ cuentaId, codigoHash, expiraEn }) {
    const sql = getSql();
    const filas = await sql`
      INSERT INTO authentication.codigos_verificacion (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})
      RETURNING id, cuenta_id, codigo_hash, intentos, usado, expira_en, creado_en
    `;
    return mapearCodigo(filas[0]);
  }

  async buscarUltimoActivo(cuentaId) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, cuenta_id, codigo_hash, intentos, usado, expira_en, creado_en
      FROM authentication.codigos_verificacion
      WHERE cuenta_id = ${cuentaId} AND usado = FALSE
      ORDER BY creado_en DESC
      LIMIT 1
    `;
    return mapearCodigo(filas[0]);
  }

  async registrarIntentoFallido(id, maxIntentos) {
    const sql = getSql();
    const filas = await sql`
      UPDATE authentication.codigos_verificacion
      SET
        intentos = intentos + 1,
        usado = CASE WHEN intentos + 1 >= ${maxIntentos} THEN TRUE ELSE usado END
      WHERE id = ${id}
      RETURNING id, cuenta_id, codigo_hash, intentos, usado, expira_en, creado_en
    `;
    return mapearCodigo(filas[0]);
  }

  async marcarUsado(id) {
    const sql = getSql();
    await sql`
      UPDATE authentication.codigos_verificacion
      SET usado = TRUE
      WHERE id = ${id}
    `;
  }
}
