import { getSql } from '../config/database.js';
import { Telefono } from '../models/Telefono.js';

function mapearTelefono(fila) {
  if (!fila) return null;
  return new Telefono({
    id: fila.id,
    usuarioId: fila.usuario_id,
    numero: fila.numero,
    tipo: fila.tipo,
    activo: fila.activo
  });
}

/**
 * Patron Repository: aisla consultas SQL de personal_management.telefono.
 */
export class TelefonoRepository {
  async listarTodos() {
    const sql = getSql();
    const filas = await sql`
      SELECT t.id, t.usuario_id, t.numero, t.tipo, t.activo
      FROM personal_management.telefono t
      INNER JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE u.estado = 1
      ORDER BY t.id ASC
    `;
    return filas.map(mapearTelefono);
  }

  async listarPorUsuario(usuarioId) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, usuario_id, numero, tipo, activo
      FROM personal_management.telefono
      WHERE usuario_id = ${usuarioId}
      ORDER BY id ASC
    `;
    return filas.map(mapearTelefono);
  }

  async buscarPorId(id) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, usuario_id, numero, tipo, activo
      FROM personal_management.telefono
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapearTelefono(filas[0]);
  }

  async crear(datos) {
    const sql = getSql();
    const filas = await sql`
      INSERT INTO personal_management.telefono (usuario_id, numero, tipo, activo)
      VALUES (${datos.usuarioId}, ${datos.numero}, ${datos.tipo}, ${datos.activo})
      RETURNING id, usuario_id, numero, tipo, activo
    `;
    return mapearTelefono(filas[0]);
  }

  async actualizar(id, datos) {
    const sql = getSql();
    const filas = await sql`
      UPDATE personal_management.telefono
      SET
        usuario_id = ${datos.usuarioId},
        numero = ${datos.numero},
        tipo = ${datos.tipo},
        activo = ${datos.activo},
        actualizado_en = NOW()
      WHERE id = ${id}
      RETURNING id, usuario_id, numero, tipo, activo
    `;
    return mapearTelefono(filas[0]);
  }

  async eliminar(id) {
    const sql = getSql();
    const filas = await sql`
      DELETE FROM personal_management.telefono
      WHERE id = ${id}
      RETURNING id
    `;
    return filas.length > 0;
  }
}
