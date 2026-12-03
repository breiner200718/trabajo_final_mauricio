import { getSql } from '../config/database.js';
import { Usuario } from '../models/Usuario.js';
import { Telefono } from '../models/Telefono.js';
import { PerfilSocial } from '../models/PerfilSocial.js';

function mapearUsuario(fila, telefonos = [], perfilesSociales = []) {
  if (!fila) return null;
  return new Usuario({
    id: fila.id,
    primerNombre: fila.primer_nombre,
    segundoNombre: fila.segundo_nombre,
    primerApellido: fila.primer_apellido,
    segundoApellido: fila.segundo_apellido,
    fechaNacimiento: fila.fecha_nacimiento,
    ciudad: fila.ciudad,
    estado: fila.estado,
    telefonos: telefonos.map((t) => t.toJSON()),
    perfilesSociales: perfilesSociales.map((p) => p.toJSON())
  });
}

/**
 * Patron Repository: aisla las consultas SQL de personal_management.usuario.
 */
export class UsuarioRepository {
  async listarActivosConDetalle() {
    const sql = getSql();
    const usuarios = await sql`
      SELECT id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE estado = 1
      ORDER BY id ASC
    `;

    if (usuarios.length === 0) return [];

    const telefonosRows = await sql`
      SELECT t.id, t.usuario_id, t.numero, t.tipo, t.activo
      FROM personal_management.telefono t
      INNER JOIN personal_management.usuario u ON u.id = t.usuario_id
      WHERE u.estado = 1
      ORDER BY t.id ASC
    `;

    const perfilesRows = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      INNER JOIN personal_management.usuario u ON u.id = p.usuario_id
      INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE u.estado = 1
      ORDER BY r.nombre ASC
    `;

    const telefonosPorUsuario = new Map();
    for (const row of telefonosRows) {
      if (!telefonosPorUsuario.has(row.usuario_id)) {
        telefonosPorUsuario.set(row.usuario_id, []);
      }
      telefonosPorUsuario.get(row.usuario_id).push(
        new Telefono({
          id: row.id,
          usuarioId: row.usuario_id,
          numero: row.numero,
          tipo: row.tipo,
          activo: row.activo
        })
      );
    }

    const perfilesPorUsuario = new Map();
    for (const row of perfilesRows) {
      if (!perfilesPorUsuario.has(row.usuario_id)) {
        perfilesPorUsuario.set(row.usuario_id, []);
      }
      perfilesPorUsuario.get(row.usuario_id).push(
        new PerfilSocial({
          redSocialId: row.red_social_id,
          usuarioId: row.usuario_id,
          urlPerfil: row.url_perfil,
          redSocialNombre: row.red_social_nombre
        })
      );
    }

    return usuarios.map((u) =>
      mapearUsuario(
        u,
        telefonosPorUsuario.get(u.id) || [],
        perfilesPorUsuario.get(u.id) || []
      )
    );
  }

  async buscarActivoPorIdConDetalle(id) {
    const sql = getSql();
    const usuarios = await sql`
      SELECT id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
      FROM personal_management.usuario
      WHERE id = ${id} AND estado = 1
      LIMIT 1
    `;
    if (usuarios.length === 0) return null;

    const telefonosRows = await sql`
      SELECT id, usuario_id, numero, tipo, activo
      FROM personal_management.telefono
      WHERE usuario_id = ${id}
      ORDER BY id ASC
    `;

    const perfilesRows = await sql`
      SELECT p.red_social_id, p.usuario_id, p.url_perfil, r.nombre AS red_social_nombre
      FROM personal_management.perfil_social p
      INNER JOIN personal_management.red_social r ON r.id = p.red_social_id
      WHERE p.usuario_id = ${id}
      ORDER BY r.nombre ASC
    `;

    return mapearUsuario(
      usuarios[0],
      telefonosRows.map(
        (t) =>
          new Telefono({
            id: t.id,
            usuarioId: t.usuario_id,
            numero: t.numero,
            tipo: t.tipo,
            activo: t.activo
          })
      ),
      perfilesRows.map(
        (p) =>
          new PerfilSocial({
            redSocialId: p.red_social_id,
            usuarioId: p.usuario_id,
            urlPerfil: p.url_perfil,
            redSocialNombre: p.red_social_nombre
          })
      )
    );
  }

  async existeActivo(id) {
    const sql = getSql();
    const filas = await sql`
      SELECT id FROM personal_management.usuario WHERE id = ${id} AND estado = 1 LIMIT 1
    `;
    return filas.length > 0;
  }

  async crear(datos) {
    const sql = getSql();
    const filas = await sql`
      INSERT INTO personal_management.usuario (
        primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
      )
      VALUES (
        ${datos.primerNombre},
        ${datos.segundoNombre ?? null},
        ${datos.primerApellido},
        ${datos.segundoApellido ?? null},
        ${datos.fechaNacimiento},
        ${datos.ciudad},
        1
      )
      RETURNING id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
    `;
    return mapearUsuario(filas[0]);
  }

  async actualizar(id, datos) {
    const sql = getSql();
    const filas = await sql`
      UPDATE personal_management.usuario
      SET
        primer_nombre = ${datos.primerNombre},
        segundo_nombre = ${datos.segundoNombre ?? null},
        primer_apellido = ${datos.primerApellido},
        segundo_apellido = ${datos.segundoApellido ?? null},
        fecha_nacimiento = ${datos.fechaNacimiento},
        ciudad = ${datos.ciudad},
        actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id, primer_nombre, segundo_nombre, primer_apellido, segundo_apellido, fecha_nacimiento, ciudad, estado
    `;
    return mapearUsuario(filas[0]);
  }

  async borradoLogico(id) {
    const sql = getSql();
    const filas = await sql`
      UPDATE personal_management.usuario
      SET estado = 0, actualizado_en = NOW()
      WHERE id = ${id} AND estado = 1
      RETURNING id
    `;
    return filas.length > 0;
  }
}
