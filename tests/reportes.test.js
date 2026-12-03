import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { PassThrough } from 'node:stream';
import jwt from 'jsonwebtoken';
import { crearApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { UpstreamServiceError } from '../src/utils/appError.js';
import { ClienteHttpConReintentosDecorator } from '../src/patterns/decorator/ClienteHttpDecorator.js';

env.jwtSecret = 'secreto_de_prueba_muy_largo_12345';

function crearTokenPrueba() {
  return jwt.sign(
    { sub: '1', id: 1, correo: 'reportes.tester@ejemplo.com', nombre: 'Tester' },
    env.jwtSecret,
    { algorithm: 'HS256', expiresIn: '1h' }
  );
}

function peticionBinaria(app, method, url, headers = {}) {
  return new Promise((resolve, reject) => {
    const socket = new PassThrough();
    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    const headersNormalizados = Object.fromEntries(
      Object.entries(headers).map(([k, v]) => [k.toLowerCase(), v])
    );
    req.headers = { host: 'localhost', ...headersNormalizados };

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
      const rawBuffer = Buffer.concat(chunks);
      const separator = Buffer.from('\r\n\r\n');
      const idx = rawBuffer.indexOf(separator);
      const bodyBuffer = idx !== -1 ? rawBuffer.subarray(idx + 4) : rawBuffer;
      resolve({
        status: res.statusCode,
        headers: res.getHeaders(),
        bodyBuffer
      });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });

    process.nextTick(() => {
      req.push(null);
    });
  });
}

test('GET /api/reportes/personas sin token responde 401', async () => {
  const app = crearApp();
  const res = await peticionBinaria(app, 'GET', '/api/reportes/personas');
  assert.equal(res.status, 401);
  const json = JSON.parse(res.bodyBuffer.toString('utf8'));
  assert.ok(json.error);
  assert.ok(Array.isArray(json.detalles));
});

test('GET /api/reportes/personas genera PDF valido con encabezados correctos y datos unidos', async () => {
  const clienteMock = {
    async obtenerJson(url) {
      if (url.endsWith('/api/usuarios')) {
        return {
          usuarios: [
            {
              id: 1,
              primerNombre: 'Sofía',
              segundoNombre: 'Alejandra',
              primerApellido: 'Peña',
              segundoApellido: 'Castañeda',
              fechaNacimiento: '1995-04-18',
              edad: 31,
              ciudad: 'Bogotá'
            },
            {
              id: 2,
              primerNombre: 'Carlos',
              primerApellido: 'Ramírez',
              fechaNacimiento: '1988-02-14',
              edad: 38,
              ciudad: 'Barranquilla'
            }
          ]
        };
      }
      if (url.endsWith('/api/telefonos')) {
        return {
          telefonos: [{ id: 1, usuarioId: 1, numero: '+573001112233', tipo: 'Celular', activo: true }]
        };
      }
      if (url.endsWith('/api/perfiles-sociales')) {
        return {
          perfilesSociales: [
            { redSocialId: 1, usuarioId: 1, urlPerfil: 'https://www.linkedin.com/in/sofia' }
          ]
        };
      }
      if (url.endsWith('/api/redes-sociales')) {
        return {
          redesSociales: [{ id: 1, nombre: 'LinkedIn', urlBase: 'https://www.linkedin.com' }]
        };
      }
      return {};
    }
  };

  const app = crearApp({ clienteHttp: clienteMock });
  const token = crearTokenPrueba();
  const res = await peticionBinaria(app, 'GET', '/api/reportes/personas', {
    Authorization: `Bearer ${token}`
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'application/pdf');
  assert.match(
    String(res.headers['content-disposition']),
    /^attachment; filename="reporte_personas_\d{4}-\d{2}-\d{2}\.pdf"$/
  );
  assert.ok(res.bodyBuffer.subarray(0, 5).toString('utf8') === '%PDF-');
  assert.ok(res.bodyBuffer.length > 1000);
});

test('GET /api/reportes/personas genera PDF indicando cuando no hay personas activas', async () => {
  const clienteMock = {
    async obtenerJson(url) {
      if (url.endsWith('/api/usuarios')) return { usuarios: [] };
      if (url.endsWith('/api/telefonos')) return { telefonos: [] };
      if (url.endsWith('/api/perfiles-sociales')) return { perfilesSociales: [] };
      if (url.endsWith('/api/redes-sociales')) return { redesSociales: [] };
      return {};
    }
  };

  const app = crearApp({ clienteHttp: clienteMock });
  const token = crearTokenPrueba();
  const res = await peticionBinaria(app, 'GET', '/api/reportes/personas', {
    Authorization: `Bearer ${token}`
  });

  assert.equal(res.status, 200);
  assert.equal(res.headers['content-type'], 'application/pdf');
  assert.ok(res.bodyBuffer.subarray(0, 5).toString('utf8') === '%PDF-');
});

test('Si srv-gestion no responde, retorna 503 en JSON y nunca un PDF incompleto', async () => {
  const clienteFallido = {
    async obtenerJson() {
      throw new UpstreamServiceError('El servicio de gestion de personal no responde', 503, [
        'ECONNREFUSED'
      ]);
    }
  };

  const decorator = new ClienteHttpConReintentosDecorator(clienteFallido, {
    maxReintentos: 1,
    esperaBaseMs: 10
  });

  const app = crearApp({ clienteHttp: decorator });
  const token = crearTokenPrueba();
  const res = await peticionBinaria(app, 'GET', '/api/reportes/personas', {
    Authorization: `Bearer ${token}`
  });

  assert.equal(res.status, 503);
  assert.match(String(res.headers['content-type']), /application\/json/);
  const json = JSON.parse(res.bodyBuffer.toString('utf8'));
  assert.ok(json.error);
  assert.ok(Array.isArray(json.detalles));
});
