import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import jwt from 'jsonwebtoken';
import { crearApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { Usuario } from '../src/models/Usuario.js';
import { Telefono } from '../src/models/Telefono.js';
import { RedSocial } from '../src/models/RedSocial.js';
import { PerfilSocial } from '../src/models/PerfilSocial.js';
import { ConflictError } from '../src/utils/appError.js';

env.jwtSecret = 'secreto_de_prueba_muy_largo_12345';

function crearTokenPrueba() {
  return jwt.sign({ sub: '1', id: 1, correo: 'tester@ejemplo.com', nombre: 'Tester' }, env.jwtSecret, {
    algorithm: 'HS256',
    expiresIn: '1h'
  });
}

function crearReposMock() {
  let seqUsuario = 1;
  let seqTelefono = 1;
  let seqRed = 1;
  const usuarios = [];
  const telefonos = [];
  const redes = [];
  const perfiles = [];

  const usuarioRepository = {
    async listarActivosConDetalle() {
      return usuarios
        .filter((u) => u.estado === 1)
        .map(
          (u) =>
            new Usuario({
              id: u.id,
              primerNombre: u.primerNombre,
              segundoNombre: u.segundoNombre,
              primerApellido: u.primerApellido,
              segundoApellido: u.segundoApellido,
              fechaNacimiento: u.fechaNacimiento,
              ciudad: u.ciudad,
              estado: u.estado,
              telefonos: telefonos.filter((t) => t.usuarioId === u.id).map((t) => t.toJSON()),
              perfilesSociales: perfiles
                .filter((p) => p.usuarioId === u.id)
                .map((p) => p.toJSON())
            })
        );
    },
    async buscarActivoPorIdConDetalle(id) {
      const lista = await this.listarActivosConDetalle();
      return lista.find((u) => u.id === id) || null;
    },
    async existeActivo(id) {
      return usuarios.some((u) => u.id === id && u.estado === 1);
    },
    async crear(datos) {
      const u = new Usuario({ id: seqUsuario++, ...datos, estado: 1 });
      usuarios.push(u);
      return u;
    },
    async actualizar(id, datos) {
      const idx = usuarios.findIndex((u) => u.id === id && u.estado === 1);
      if (idx === -1) return null;
      usuarios[idx] = new Usuario({ id, ...datos, estado: 1 });
      return usuarios[idx];
    },
    async borradoLogico(id) {
      const idx = usuarios.findIndex((u) => u.id === id && u.estado === 1);
      if (idx === -1) return false;
      const u = usuarios[idx];
      usuarios[idx] = new Usuario({
        id: u.id,
        primerNombre: u.primerNombre,
        segundoNombre: u.segundoNombre,
        primerApellido: u.primerApellido,
        segundoApellido: u.segundoApellido,
        fechaNacimiento: u.fechaNacimiento,
        ciudad: u.ciudad,
        estado: 0
      });
      return true;
    }
  };

  const telefonoRepository = {
    async listarTodos() {
      return telefonos.filter((t) => usuarios.some((u) => u.id === t.usuarioId && u.estado === 1));
    },
    async listarPorUsuario(usuarioId) {
      return telefonos.filter((t) => t.usuarioId === usuarioId);
    },
    async buscarPorId(id) {
      return telefonos.find((t) => t.id === id) || null;
    },
    async crear(datos) {
      const t = new Telefono({ id: seqTelefono++, ...datos });
      telefonos.push(t);
      return t;
    },
    async actualizar(id, datos) {
      const idx = telefonos.findIndex((t) => t.id === id);
      if (idx === -1) return null;
      telefonos[idx] = new Telefono({ id, ...datos });
      return telefonos[idx];
    },
    async eliminar(id) {
      const idx = telefonos.findIndex((t) => t.id === id);
      if (idx === -1) return false;
      telefonos.splice(idx, 1);
      return true;
    }
  };

  const redSocialRepository = {
    async listarTodas() {
      return redes;
    },
    async buscarPorId(id) {
      return redes.find((r) => r.id === id) || null;
    },
    async crear(datos) {
      if (redes.some((r) => r.nombre.toLowerCase() === datos.nombre.toLowerCase())) {
        throw new ConflictError('Ya existe una red social registrada con ese nombre');
      }
      const r = new RedSocial({ id: seqRed++, ...datos });
      redes.push(r);
      return r;
    },
    async actualizar(id, datos) {
      const idx = redes.findIndex((r) => r.id === id);
      if (idx === -1) return null;
      redes[idx] = new RedSocial({ id, ...datos });
      return redes[idx];
    },
    async eliminar(id) {
      const idx = redes.findIndex((r) => r.id === id);
      if (idx === -1) return false;
      if (perfiles.some((p) => p.redSocialId === id)) {
        throw new ConflictError('No se puede eliminar la red social porque tiene perfiles asociados');
      }
      redes.splice(idx, 1);
      return true;
    }
  };

  const perfilSocialRepository = {
    async listarTodos() {
      return perfiles;
    },
    async listarPorUsuario(usuarioId) {
      return perfiles.filter((p) => p.usuarioId === usuarioId);
    },
    async crear(datos) {
      if (perfiles.some((p) => p.redSocialId === datos.redSocialId && p.usuarioId === datos.usuarioId)) {
        throw new ConflictError('La persona ya tiene un perfil registrado en esta red social');
      }
      const red = redes.find((r) => r.id === datos.redSocialId);
      const p = new PerfilSocial({ ...datos, redSocialNombre: red?.nombre });
      perfiles.push(p);
      return p;
    },
    async actualizar(redSocialId, usuarioId, datos) {
      const idx = perfiles.findIndex(
        (p) => p.redSocialId === redSocialId && p.usuarioId === usuarioId
      );
      if (idx === -1) return null;
      perfiles[idx] = new PerfilSocial({
        redSocialId,
        usuarioId,
        urlPerfil: datos.urlPerfil,
        redSocialNombre: perfiles[idx].redSocialNombre
      });
      return perfiles[idx];
    },
    async eliminar(redSocialId, usuarioId) {
      const idx = perfiles.findIndex(
        (p) => p.redSocialId === redSocialId && p.usuarioId === usuarioId
      );
      if (idx === -1) return false;
      perfiles.splice(idx, 1);
      return true;
    }
  };

  return { usuarioRepository, telefonoRepository, redSocialRepository, perfilSocialRepository };
}

function peticion(app, method, url, body = null, headers = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    const headersNormalizados = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.headers = { host: 'localhost', ...headersNormalizados };

    let payload = null;
    if (body !== null) {
      payload = JSON.stringify(body);
      req.headers['content-type'] = 'application/json';
      req.headers['content-length'] = String(Buffer.byteLength(payload));
    }

    const res = new http.ServerResponse(req);
    const chunks = [];
    res.assignSocket(socket);
    res.write = (chunk) => {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      return true;
    };
    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      }
      const raw = Buffer.concat(chunks).toString('utf8');
      const cuerpo = raw.includes('\r\n\r\n') ? raw.split('\r\n\r\n').slice(1).join('\r\n\r\n') : raw;
      let data = null;
      try {
        data = JSON.parse(cuerpo);
      } catch {
        data = cuerpo;
      }
      resolve({ status: res.statusCode, data });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payload !== null) req.push(payload);
      req.push(null);
    });
  });
}

test('CRUD completo de personas, telefonos, redes y perfiles con reglas de negocio y JWT', async () => {
  const repos = crearReposMock();
  const app = crearApp(repos);
  const token = crearTokenPrueba();
  const auth = { Authorization: `Bearer ${token}` };

  // 1. Sin token -> 401
  const resSinAuth = await peticion(app, 'GET', '/api/usuarios');
  assert.equal(resSinAuth.status, 401);

  // 2. Fecha futura o inexistente -> 400
  const resFechaMala = await peticion(
    app,
    'POST',
    '/api/usuarios',
    {
      primerNombre: 'Sofía',
      primerApellido: 'Peña',
      fechaNacimiento: '2026-02-30',
      ciudad: 'Bogotá'
    },
    auth
  );
  assert.equal(resFechaMala.status, 400);

  // 3. Crear persona -> 201, ignora edad/estado enviados, calcula edad en servidor
  const resCrearPersona = await peticion(
    app,
    'POST',
    '/api/usuarios',
    {
      primerNombre: 'Sofía',
      primerApellido: 'Peña',
      fechaNacimiento: '2000-01-15',
      ciudad: 'Bogotá',
      edad: 99,
      estado: 0
    },
    auth
  );
  assert.equal(resCrearPersona.status, 201);
  assert.equal(resCrearPersona.data.usuario.estado, 1);
  assert.ok(resCrearPersona.data.usuario.edad >= 25 && resCrearPersona.data.usuario.edad <= 27);

  // 4. Crear telefono invalido -> 400; valido -> 201
  const resTelMalo = await peticion(
    app,
    'POST',
    '/api/telefonos',
    { usuarioId: 1, numero: '123', tipo: 'Beepers' },
    auth
  );
  assert.equal(resTelMalo.status, 400);

  const resTel = await peticion(
    app,
    'POST',
    '/api/telefonos',
    { usuarioId: 1, numero: '+573001112233', tipo: 'Celular', activo: true },
    auth
  );
  assert.equal(resTel.status, 201);

  // 5. Crear red social y perfil social + conflictos 409
  const resRed = await peticion(
    app,
    'POST',
    '/api/redes-sociales',
    { nombre: 'LinkedIn', urlBase: 'https://www.linkedin.com' },
    auth
  );
  assert.equal(resRed.status, 201);

  const resPerfilUrlMala = await peticion(
    app,
    'POST',
    '/api/perfiles-sociales',
    { usuarioId: 1, redSocialId: 1, urlPerfil: 'ftp://invalida.com' },
    auth
  );
  assert.equal(resPerfilUrlMala.status, 400);

  const resPerfil = await peticion(
    app,
    'POST',
    '/api/perfiles-sociales',
    { usuarioId: 1, redSocialId: 1, urlPerfil: 'https://www.linkedin.com/in/sofia' },
    auth
  );
  assert.equal(resPerfil.status, 201);

  // Perfil duplicado en la misma red social -> 409
  const resPerfilDup = await peticion(
    app,
    'POST',
    '/api/perfiles-sociales',
    { usuarioId: 1, redSocialId: 1, urlPerfil: 'https://www.linkedin.com/in/sofia2' },
    auth
  );
  assert.equal(resPerfilDup.status, 409);

  // No se puede eliminar red social con perfiles asociados -> 409
  const resEliminarRedConflicto = await peticion(app, 'DELETE', '/api/redes-sociales/1', null, auth);
  assert.equal(resEliminarRedConflicto.status, 409);

  // 6. Detalle de persona incluye telefonos y perfiles
  const resDetalle = await peticion(app, 'GET', '/api/usuarios/1', null, auth);
  assert.equal(resDetalle.status, 200);
  assert.equal(resDetalle.data.usuario.telefonos.length, 1);
  assert.equal(resDetalle.data.usuario.perfilesSociales.length, 1);

  // 7. Borrado logico de persona -> no aparece en listados
  const resBorrar = await peticion(app, 'DELETE', '/api/usuarios/1', null, auth);
  assert.equal(resBorrar.status, 200);

  const resListado = await peticion(app, 'GET', '/api/usuarios', null, auth);
  assert.equal(resListado.status, 200);
  assert.equal(resListado.data.usuarios.length, 0);
});
