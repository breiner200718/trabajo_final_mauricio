import { getSql } from '../config/database.js';
import { RedSocial } from '../models/RedSocial.js';
import { ConflictError } from '../utils/appError.js';

function mapearRedSocial(fila) {
  if (!fila) return null;
  return new RedSocial({
    id: fila.id,
    nombre: fila.nombre,
    urlBase: fila.url_base
  });
}

/**
 * Patron Repository: aisla consultas SQL de personal_management.red_social.
 */
export class RedSocialRepository {
  async listarTodas() {
    const sql = getSql();
    const filas = await sql`
      SELECT id, nombre, url_base
      FROM personal_management.red_social
      ORDER BY id ASC
    `;
    return filas.map(mapearRedSocial);
  }

  async buscarPorId(id) {
    const sql = getSql();
    const filas = await sql`
      SELECT id, nombre, url_base
      FROM personal_management.red_social
      WHERE id = ${id}
      LIMIT 1
    `;
    return mapearRedSocial(filas[0]);
  }

  async crear(datos) {
    const sql = getSql();
    try {
      const filas = await sql`
        INSERT INTO personal_management.red_social (nombre, url_base)
        VALUES (${datos.nombre}, ${datos.urlBase ?? null})
        RETURNING id, nombre, url_base
      `;
      return mapearRedSocial(filas[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('Ya existe una red social registrada con ese nombre');
      }
      throw error;
    }
  }

  async actualizar(id, datos) {
    const sql = getSql();
    try {
      const filas = await sql`
        UPDATE personal_management.red_social
        SET
          nombre = ${datos.nombre},
          url_base = ${datos.urlBase ?? null},
          actualizado_en = NOW()
        WHERE id = ${id}
        RETURNING id, nombre, url_base
      `;
      return mapearRedSocial(filas[0]);
    } catch (error) {
      if (error.code === '23505') {
        throw new ConflictError('Ya existe una red social registrada con ese nombre');
      }
      throw error;
    }
  }

  async eliminar(id) {
    const sql = getSql();
    try {
      const filas = await sql`
        DELETE FROM personal_management.red_social
        WHERE id = ${id}
        RETURNING id
      `;
      return filas.length > 0;
    } catch (error) {
      if (error.code === '23503') {
        throw new ConflictError(
          'No se puede eliminar la red social porque tiene perfiles asociados'
        );
      }
      throw error;
    }
  }
}
