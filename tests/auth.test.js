import test from 'node:test';
import assert from 'node:assert/strict';
import { PassThrough } from 'node:stream';
import http from 'node:http';
import { Cuenta } from '../src/models/Cuenta.js';
import { IdentidadOAuth } from '../src/models/IdentidadOAuth.js';
import { CodigoVerificacion } from '../src/models/CodigoVerificacion.js';
import { crearApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { sha256 } from '../src/utils/crypto.js';

env.jwtSecret = 'secreto_de_prueba_muy_largo_12345';
env.jwtExpiresIn = '1h';

function crearReposMock() {
  let seqCuenta = 1;
  let seqIdentidad = 1;
  let seqVerif = 1;
  const cuentas = [];
  const identidades = [];
  const codigosVerif = [];
  const estadosOAuth = [];
  const codigosOAuth = [];

  const cuentaRepository = {
    async buscarPorCorreo(correo) {
      return cuentas.find((c) => c.correo === correo) || null;
    },
    async buscarPorId(id) {
      return cuentas.find((c) => c.id === id) || null;
    },
    async crear({ correo, nombre, passwordHash, verificada }) {
      const c = new Cuenta({
        id: seqCuenta++,
        correo,
        nombre,
        passwordHash,
        verificada,
        creadoEn: new Date()
      });
      cuentas.push(c);
      return c;
    },
    async marcarVerificada(id) {
      const idx = cuentas.findIndex((c) => c.id === id);
      const old = cuentas[idx];
      cuentas[idx] = new Cuenta({
        id: old.id,
        correo: old.correo,
        nombre: old.nombre,
        passwordHash: old.passwordHash,
        verificada: true,
        creadoEn: old.creadoEn
      });
      return cuentas[idx];
    },
    async anularPasswordYVerificar(id) {
      const idx = cuentas.findIndex((c) => c.id === id);
      const old = cuentas[idx];
      cuentas[idx] = new Cuenta({
        id: old.id,
        correo: old.correo,
        nombre: old.nombre,
        passwordHash: null,
        verificada: true,
        creadoEn: old.creadoEn
      });
      return cuentas[idx];
    }
  };

  const identidadRepository = {
    async buscarPorProveedorYUsuario(proveedor, proveedorUsuarioId) {
      return (
        identidades.find(
          (i) => i.proveedor === proveedor && i.proveedorUsuarioId === proveedorUsuarioId
        ) || null
      );
    },
    async listarPorCuenta(cuentaId) {
      return identidades.filter((i) => i.cuentaId === cuentaId);
    },
    async crearOVincular({ cuentaId, proveedor, proveedorUsuarioId, correoProveedor, nombreProveedor }) {
      const nueva = new IdentidadOAuth({
        id: seqIdentidad++,
        cuentaId,
        proveedor,
        proveedorUsuarioId,
        correoProveedor,
        nombreProveedor
      });
      identidades.push(nueva);
      return nueva;
    }
  };

  const verificacionRepository = {
    async invalidarPendientes(cuentaId) {
      for (let i = 0; i < codigosVerif.length; i++) {
        const c = codigosVerif[i];
        if (c.cuentaId === cuentaId && !c.usado) {
          codigosVerif[i] = new CodigoVerificacion({
            id: c.id,
            cuentaId: c.cuentaId,
            codigoHash: c.codigoHash,
            intentos: c.intentos,
            usado: true,
            expiraEn: c.expiraEn
          });
        }
      }
    },
    async crear({ cuentaId, codigoHash, expiraEn }) {
      const reg = new CodigoVerificacion({
        id: seqVerif++,
        cuentaId,
        codigoHash,
        intentos: 0,
        usado: false,
        expiraEn
      });
      codigosVerif.push(reg);
      return reg;
    },
    async buscarUltimoActivo(cuentaId) {
      const activos = codigosVerif.filter((c) => c.cuentaId === cuentaId && !c.usado);
      return activos[activos.length - 1] || null;
    },
    async registrarIntentoFallido(id, maxIntentos) {
      const idx = codigosVerif.findIndex((c) => c.id === id);
      const c = codigosVerif[idx];
      const intentos = c.intentos + 1;
      codigosVerif[idx] = new CodigoVerificacion({
        id: c.id,
        cuentaId: c.cuentaId,
        codigoHash: c.codigoHash,
        intentos,
        usado: intentos >= maxIntentos ? true : c.usado,
        expiraEn: c.expiraEn
      });
      return codigosVerif[idx];
    },
    async marcarUsado(id) {
      const idx = codigosVerif.findIndex((c) => c.id === id);
      const c = codigosVerif[idx];
      codigosVerif[idx] = new CodigoVerificacion({
        id: c.id,
        cuentaId: c.cuentaId,
        codigoHash: c.codigoHash,
        intentos: c.intentos,
        usado: true,
        expiraEn: c.expiraEn
      });
    }
  };

  const oauthRepository = {
    async guardarEstado(item) {
      estadosOAuth.push({ ...item, usado: false });
    },
    async consumirEstado({ stateHash, proveedor }) {
      const idx = estadosOAuth.findIndex(
        (e) => e.stateHash === stateHash && e.proveedor === proveedor && !e.usado
      );
      if (idx === -1) return false;
      estadosOAuth[idx].usado = true;
      return true;
    },
    async guardarCodigoOAuth(item) {
      codigosOAuth.push({ ...item, usado: false });
    },
    async consumirCodigoOAuth(codigoHash) {
      const idx = codigosOAuth.findIndex((c) => c.codigoHash === codigoHash && !c.usado);
      if (idx === -1) return null;
      codigosOAuth[idx].usado = true;
      return codigosOAuth[idx].cuentaId;
    }
  };

  return { cuentaRepository, identidadRepository, verificacionRepository, oauthRepository };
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
      resolve({ status: res.statusCode, headers: res.getHeaders(), data });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      if (payload !== null) {
        req.push(payload);
      }
      req.push(null);
    });
  });
}

test('Flujo completo de registro, validacion, verificacion, reenvio, login y perfil', async () => {
  const repos = crearReposMock();
  let ultimoCodigoEnviado = null;
  const emailService = {
    async enviarCodigoVerificacion({ codigo }) {
      ultimoCodigoEnviado = codigo;
      return { enviado: true, status: 200 };
    }
  };

  const app = crearApp({ ...repos, emailService });

  // 1. Endpoint raiz activo
  const resRoot = await peticion(app, 'GET', '/');
  assert.equal(resRoot.status, 200);
  assert.equal(resRoot.data.servicio, 'srv-autenticacion');

  // 2. Validacion de contraseña debil -> 400 con formato uniforme
  const resDebil = await peticion(app, 'POST', '/api/auth/registro', {
    correo: ' Ana@Ejemplo.com ',
    password: 'abc',
    nombre: 'Ana Maria'
  });
  assert.equal(resDebil.status, 400);
  assert.ok(Array.isArray(resDebil.data.detalles));

  // 3. Registro exitoso -> 201 y correo normalizado
  const resReg = await peticion(app, 'POST', '/api/auth/registro', {
    correo: ' Ana@Ejemplo.com ',
    password: 'ClaveSegura123',
    nombre: 'Ana Maria'
  });
  assert.equal(resReg.status, 201);
  assert.equal(resReg.data.usuario.correo, 'ana@ejemplo.com');
  assert.equal(resReg.data.usuario.passwordHash, undefined);
  assert.equal(resReg.data.correoEnviado, true);
  assert.match(ultimoCodigoEnviado, /^\d{6}$/);

  const primerCodigo = ultimoCodigoEnviado;

  // 4. Reenviar verificacion anula el codigo anterior
  const resReenvio = await peticion(app, 'POST', '/api/auth/reenviar-verificacion', {
    correo: 'ana@ejemplo.com'
  });
  assert.equal(resReenvio.status, 200);
  assert.equal(resReenvio.data.correoEnviado, true);
  const segundoCodigo = ultimoCodigoEnviado;

  // Si primer y segundo codigo difieren, verificar que el primero ya no funciona
  if (primerCodigo !== segundoCodigo) {
    const resViejo = await peticion(app, 'POST', '/api/auth/verificar', {
      correo: 'ana@ejemplo.com',
      codigo: primerCodigo
    });
    assert.equal(resViejo.status, 400);
  }

  // 5. Correo duplicado -> 409
  const resDup = await peticion(app, 'POST', '/api/auth/registro', {
    correo: 'ana@ejemplo.com',
    password: 'ClaveSegura123',
    nombre: 'Ana Maria'
  });
  assert.equal(resDup.status, 409);

  // 6. Login sin verificar con clave correcta -> 403
  const resNoVerif = await peticion(app, 'POST', '/api/auth/login', {
    correo: 'ana@ejemplo.com',
    password: 'ClaveSegura123'
  });
  assert.equal(resNoVerif.status, 403);

  // 7. Login con clave errada vs correo inexistente -> mismo mensaje 401
  const resErr1 = await peticion(app, 'POST', '/api/auth/login', {
    correo: 'ana@ejemplo.com',
    password: 'Incorrecta123'
  });
  const resErr2 = await peticion(app, 'POST', '/api/auth/login', {
    correo: 'noexiste@ejemplo.com',
    password: 'Incorrecta123'
  });
  assert.equal(resErr1.status, 401);
  assert.equal(resErr2.status, 401);
  assert.equal(resErr1.data.error, resErr2.data.error);

  // 8. Verificar con codigo correcto -> 200
  const resVerif = await peticion(app, 'POST', '/api/auth/verificar', {
    correo: 'ana@ejemplo.com',
    codigo: segundoCodigo
  });
  assert.equal(resVerif.status, 200);
  assert.equal(resVerif.data.usuario.verificada, true);

  // 9. Reuso de codigo ya usado -> 400
  const resReuso = await peticion(app, 'POST', '/api/auth/verificar', {
    correo: 'ana@ejemplo.com',
    codigo: segundoCodigo
  });
  assert.equal(resReuso.status, 400);

  // 10. Login exitoso -> 200 + JWT
  const resLogin = await peticion(app, 'POST', '/api/auth/login', {
    correo: 'ana@ejemplo.com',
    password: 'ClaveSegura123'
  });
  assert.equal(resLogin.status, 200);
  assert.ok(resLogin.data.token);

  // 11. Perfil sin token -> 401; con token -> 200 sin datos sensibles
  const resSinToken = await peticion(app, 'GET', '/api/auth/perfil');
  assert.equal(resSinToken.status, 401);

  const resPerfil = await peticion(app, 'GET', '/api/auth/perfil', null, {
    Authorization: `Bearer ${resLogin.data.token}`
  });
  assert.equal(resPerfil.status, 200);
  assert.equal(resPerfil.data.usuario.correo, 'ana@ejemplo.com');
  assert.equal(resPerfil.data.usuario.passwordHash, undefined);
});

test('Limite maximo de 5 intentos fallidos invalida el codigo de verificacion', async () => {
  const repos = crearReposMock();
  const emailService = {
    async enviarCodigoVerificacion() {
      return { enviado: true, status: 200 };
    }
  };
  const app = crearApp({ ...repos, emailService });

  await peticion(app, 'POST', '/api/auth/registro', {
    correo: 'intentos@ejemplo.com',
    password: 'ClaveSegura123',
    nombre: 'Intentos'
  });

  for (let i = 0; i < 5; i++) {
    const r = await peticion(app, 'POST', '/api/auth/verificar', {
      correo: 'intentos@ejemplo.com',
      codigo: '000000'
    });
    assert.equal(r.status, 400);
  }

  const cuenta = await repos.cuentaRepository.buscarPorCorreo('intentos@ejemplo.com');
  const activo = await repos.verificacionRepository.buscarUltimoActivo(cuenta.id);
  assert.equal(activo, null);
});

test('Si EmailJS falla al registrar, el servicio no se detiene e informa correoEnviado: false', async () => {
  const repos = crearReposMock();
  const emailService = {
    async enviarCodigoVerificacion() {
      throw new Error('Cuota EmailJS agotada');
    }
  };
  const app = crearApp({ ...repos, emailService });

  const res = await peticion(app, 'POST', '/api/auth/registro', {
    correo: 'pedro@ejemplo.com',
    password: 'ClaveSegura123',
    nombre: 'Pedro'
  });
  assert.equal(res.status, 201);
  assert.equal(res.data.correoEnviado, false);
});

test('Canje de codigo OAuth de un solo uso entrega JWT y no permite reuso', async () => {
  const repos = crearReposMock();
  const app = crearApp({ ...repos });

  const cuenta = await repos.cuentaRepository.crear({
    correo: 'oauth@ejemplo.com',
    nombre: 'Usuario OAuth',
    passwordHash: null,
    verificada: true
  });

  const codigoPlano = 'codigo_oauth_de_prueba_12345';
  await repos.oauthRepository.guardarCodigoOAuth({
    cuentaId: cuenta.id,
    codigoHash: sha256(codigoPlano),
    expiraEn: new Date(Date.now() + 300000)
  });

  const resToken = await peticion(app, 'POST', '/api/auth/oauth/token', {
    codigo: codigoPlano
  });
  assert.equal(resToken.status, 200);
  assert.ok(resToken.data.token);

  const resReuso = await peticion(app, 'POST', '/api/auth/oauth/token', {
    codigo: codigoPlano
  });
  assert.equal(resReuso.status, 401);
});

test('GET /api/auth/proveedores responde estado de configuracion OAuth', async () => {
  const repos = crearReposMock();
  const app = crearApp({ ...repos });

  const res = await peticion(app, 'GET', '/api/auth/proveedores');
  assert.equal(res.status, 200);
  assert.equal(typeof res.data.google, 'boolean');
  assert.equal(typeof res.data.facebook, 'boolean');
});

test('GET /api/auth/google conserva redirect_to valido de Vercel en el parametro state', async () => {
  const repos = crearReposMock();
  env.google.clientId = 'test_client_id';
  env.google.callbackUrl = 'https://srv-autenticacion.vercel.app/api/auth/google/callback';
  const app = crearApp({ ...repos });

  const destino = 'https://mi-frontend-personalizado.vercel.app/';
  const res = await peticion(
    app,
    'GET',
    `/api/auth/google?redirect_to=${encodeURIComponent(destino)}`
  );
  assert.equal(res.status, 302);
  const loc = new URL(res.headers.location);
  const state = loc.searchParams.get('state');
  assert.ok(state.includes('.'));
  const [, encoded] = state.split('.');
  assert.equal(Buffer.from(encoded, 'base64url').toString('utf8'), destino);
});
