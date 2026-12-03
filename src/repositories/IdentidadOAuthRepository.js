import { getSql } from '../config/database.js';
import { IdentidadOAuth } from '../models/IdentidadOAuth.js';

function mapearIdentidad(fila) {
  if (!fila) return null;
  return new IdentidadOAuth({
    id: fila.id,
    cuentaId: fila.cuenta_id,
    proveedor: fila.proveedor,
    proveedorUsuarioId: fila.proveedor_usuario_id,
    correoProveedor: fila.correo_proveedor,
    nombreProveedor: fila.nombre_proveedor,
    creadoEn: fila.creado_en
  });
}

/**
 * Patron Repository: aisla consultas SQL sobre authentication.identidades_oauth.
 */
export class IdentidadOAuthRepository {
  async buscarPorProveedorYUsuario(proveedor, proveedorUsuarioId) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, cuenta_id, proveedor, proveedor_usuario_id, correo_proveedor, nombre_proveedor, creado_en
      FROM authentication.identidades_oauth
      WHERE proveedor = ${proveedor} AND proveedor_usuario_id = ${proveedorUsuarioId}
      LIMIT 1
    `;
    return mapearIdentidad(filas[0]);
  }

  async listarPorCuenta(cuentaId) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, cuenta_id, proveedor, proveedor_usuario_id, correo_proveedor, nombre_proveedor, creado_en
      FROM authentication.identidades_oauth
      WHERE cuenta_id = ${cuentaId}
      ORDER BY creado_en ASC
    `;
    return filas.map(mapearIdentidad);
  }

  async crearOVincular({ cuentaId, proveedor, proveedorUsuarioId, correoProveedor, nombreProveedor }) {
    const sql = getSql();
    const filas = await sql`
      INSERT INTO authentication.identidades_oauth (
        cuenta_id, proveedor, proveedor_usuario_id, correo_proveedor, nombre_proveedor
      )
      VALUES (${cuentaId}, ${proveedor}, ${proveedorUsuarioId}, ${correoProveedor}, ${nombreProveedor})
      ON CONFLICT (cuenta_id, proveedor)
      DO UPDATE SET
        proveedor_usuario_id = EXCLUDED.proveedor_usuario_id,
        correo_proveedor = EXCLUDED.correo_proveedor,
        nombre_proveedor = EXCLUDED.nombre_proveedor
      RETURNING id, cuenta_id, proveedor, proveedor_usuario_id, correo_proveedor, nombre_proveedor, creado_en
    `;
    return mapearIdentidad(filas[0]);
  }
}
