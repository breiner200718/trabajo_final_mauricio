import { getSql } from '../config/database.js';

/**
 * Patron Repository: almacena en PostgreSQL los parametros state y codigos OAuth de un solo uso
 * para tolerar reinicios e instancias multiples en la nube.
 */
export class OAuthEstadoCodigoRepository {
  async guardarEstado({ stateHash, proveedor, expiraEn }) {
    const sql = getSql();
    await sql`
      INSERT INTO authentication.estados_oauth (state_hash, proveedor, expira_en)
      VALUES (${stateHash}, ${proveedor}, ${expiraEn})
    `;
  }

  async consumirEstado({ stateHash, proveedor }) {
    const sql = getSql();
    const filas = await sql`
      UPDATE authentication.estados_oauth
      SET usado = TRUE
      WHERE state_hash = ${stateHash}
        AND proveedor = ${proveedor}
        AND usado = FALSE
        AND expira_en > NOW()
      RETURNING id
    `;
    return filas.length > 0;
  }

  async guardarCodigoOAuth({ cuentaId, codigoHash, expiraEn }) {
    const sql = getSql();
    await sql`
      INSERT INTO authentication.codigos_oauth (cuenta_id, codigo_hash, expira_en)
      VALUES (${cuentaId}, ${codigoHash}, ${expiraEn})
    `;
  }

  async consumirCodigoOAuth(codigoHash) {
    const sql = getSql();
    const filas = await sql`
      UPDATE authentication.codigos_oauth
      SET usado = TRUE
      WHERE codigo_hash = ${codigoHash}
        AND usado = FALSE
        AND expira_en > NOW()
      RETURNING cuenta_id
    `;
    return filas[0]?.cuenta_id || null;
  }
}
