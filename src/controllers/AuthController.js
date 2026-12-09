import { env } from '../config/env.js';

function escapeHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export class AuthController {
  #authService;

  constructor(authService) {
    this.#authService = authService;
  }

  registrar = async (req, res, next) => {
    try {
      const resultado = await this.#authService.registrar(req.body);
      return res.status(201).json(resultado);
    } catch (error) {
      return next(error);
    }
  };

  verificar = async (req, res, next) => {
    try {
      const datos = req.method === 'GET' ? req.query : req.body;
      const resultado = await this.#authService.verificarCorreo(datos);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };

  reenviarVerificacion = async (req, res, next) => {
    try {
      const resultado = await this.#authService.reenviarVerificacion(req.body);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };

  login = async (req, res, next) => {
    try {
      const resultado = await this.#authService.loginCorreo(req.body);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };

  googleIniciar = async (req, res, next) => {
    try {
      const url = await this.#authService.iniciarOAuth('google', req.query?.redirect_to);
      return res.redirect(302, url);
    } catch (error) {
      return next(error);
    }
  };

  googleCallback = async (req, res, next) => {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('google', req.query);
      return res.redirect(302, redirectUrl);
    } catch (error) {
      return next(error);
    }
  };

  facebookIniciar = async (req, res, next) => {
    try {
      const url = await this.#authService.iniciarOAuth('facebook', req.query?.redirect_to);
      return res.redirect(302, url);
    } catch (error) {
      return next(error);
    }
  };

  facebookCallback = async (req, res, next) => {
    try {
      const redirectUrl = await this.#authService.procesarCallbackOAuth('facebook', req.query);
      return res.redirect(302, redirectUrl);
    } catch (error) {
      return next(error);
    }
  };

  oauthToken = async (req, res, next) => {
    try {
      const resultado = await this.#authService.canjearCodigoOAuth(req.body || {});
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };

  oauthResultado = async (req, res, next) => {
    try {
      const codigo = req.query.codigo ? String(req.query.codigo) : '';
      const errorMsg = req.query.error ? String(req.query.error) : '';

      if (req.accepts(['json', 'html']) === 'json') {
        return res.status(200).json({
          ok: Boolean(codigo),
          codigo: codigo || null,
          error: errorMsg || null,
          instruccion: 'Intercambia este codigo en POST /api/auth/oauth/token'
        });
      }

      const codigoSeguro = escapeHtml(codigo);
      const errorSeguro = escapeHtml(errorMsg);

      const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>Resultado OAuth 2.0 - srv-autenticacion</title>
  <style>
    body { font-family: system-ui, sans-serif; background: #0f172a; color: #e2e8f0; display: flex; justify-content: center; align-items: center; min-height: 100vh; margin: 0; padding: 16px; }
    .card { background: #1e293b; border: 1px solid #334155; border-radius: 12px; max-width: 560px; width: 100%; padding: 24px; box-shadow: 0 10px 30px rgba(0,0,0,0.35); }
    h1 { margin-top: 0; font-size: 1.25rem; color: #38bdf8; }
    code, pre { background: #0f172a; border: 1px solid #334155; border-radius: 8px; padding: 12px; display: block; word-break: break-all; color: #a7f3d0; font-size: 0.9rem; }
    button { margin-top: 12px; background: #0284c7; color: #fff; border: none; border-radius: 8px; padding: 10px 16px; cursor: pointer; font-weight: 600; }
    button:hover { background: #0369a1; }
    .muted { color: #94a3b8; font-size: 0.9rem; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Resultado de autenticacion OAuth 2.0</h1>
    ${
      codigoSeguro
        ? `<p class="muted">Codigo de un solo uso recibido (expira en 5 minutos):</p>
           <code id="codigo">${codigoSeguro}</code>
           <button type="button" onclick="canjear()">Canjear por JWT ahora (POST /api/auth/oauth/token)</button>
           <pre id="salida" style="display:none; margin-top:12px;"></pre>
           <script>
             async function canjear() {
               const salida = document.getElementById('salida');
               salida.style.display = 'block';
               salida.textContent = 'Consultando...';
               const resp = await fetch('/api/auth/oauth/token', {
                 method: 'POST',
                 headers: { 'Content-Type': 'application/json' },
                 body: JSON.stringify({ codigo: ${JSON.stringify(codigo)} })
               });
               const data = await resp.json();
               salida.textContent = JSON.stringify(data, null, 2);
             }
           </script>`
        : `<p class="muted">${errorSeguro || 'No se recibio ningun codigo OAuth en la URL.'}</p>`
    }
  </div>
</body>
</html>`;

      return res.status(200).type('html').send(html);
    } catch (error) {
      return next(error);
    }
  };

  perfil = async (req, res, next) => {
    try {
      const perfil = await this.#authService.obtenerPerfil(req.usuario.id);
      return res.status(200).json({ usuario: perfil });
    } catch (error) {
      return next(error);
    }
  };

  proveedores = async (req, res) => {
    return res.status(200).json({
      google: Boolean(env.google.clientId && env.google.clientSecret),
      facebook: Boolean(env.facebook.appId && env.facebook.appSecret)
    });
  };
}
