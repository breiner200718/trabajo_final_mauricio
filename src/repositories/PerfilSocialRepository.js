import { getSql } from '../config/database.js';
import { PerfilSocial } from '../models/PerfilSocial.js';
import { BadRequestError, ConflictError } from '../utils/appError.js';

function mapearPerfilSocial(fila) {
  if (!fila) return null;
  return new PerfilSocial({
    redSocialId: fila.red_social_id,
    usuarioId: fila.usuario_id,
    urlPerfil: fila.url_perfil,
    redSocialNombre: fila.red_social_nombre || null
  });
}

/**
 * Patron Repository: aisla consultas SQL de personal_management.perfil_social.
 */
export class PerfilSocialRepository {
  async listarTodos() {
    const sql = getSql();
    const filas = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      INNER JOIN personal_management.usuario u ON u.id = p.usuario_id
      INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE u.estado = 1
      ORDER BY p.usuario_id ASC, r.nombre ASC
    `;
    return filas.map(mapearPerfilSocial);
  }

  async listarPorUsuario(usuarioId) {
    const sql = getSql();
    const filas = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${usuarioId}
      ORDER BY r.nombre ASC
    `;
    return filas.map(mapearPerfilSocial);
  }

  async crear(datos) {
    const sql = getSql();
    try {
      const filas = await sql`
        INSERT INTO personal_management.perfil_social (red_social_id, usuario_id, url_perfil)
        VALUES (${datos.redSocialId}, ${datos.usuarioId}, ${datos.urlPerfil})
        RETURNING red_social_id, usuario_id, url_perfil
      `;
      return mapearPerfilSocial(filas[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('La persona ya tiene un perfil registrado en esta red social');
      }
      if (error.code === '23503') {
        throw new BadRequestError('La persona o la red social referenciada no existe');
      }
      throw error;
    }
  }

  async actualizar(redSocialId, usuarioId, datos) {
    const sql = getSql();
    const filas = await sql`
      UPDATE personal_management.perfil_social
      SET url_perfil = ${datos.urlPerfil}, actualizado_en = NOW()
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id, usuario_id, url_perfil
    `;
    return mapearPerfilSocial(filas[0]);
  }

  async eliminar(redSocialId, usuarioId) {
    const sql = getSql();
    const filas = await sql`
      DELETE FROM personal_management.perfil_social
      WHERE red_social_id = ${redSocialId} AND usuario_id = ${usuarioId}
      RETURNING red_social_id
    `;
    return filas.length > 0;
  }
}
