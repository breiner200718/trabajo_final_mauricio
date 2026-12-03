import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { AuthController } from './controllers/AuthController.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { AdaptadorPerfilFacebook } from './patterns/adapter/AdaptadorPerfilFacebook.js';
import { AdaptadorPerfilGoogle } from './patterns/adapter/AdaptadorPerfilGoogle.js';
import { BusEventos } from './patterns/observer/BusEventos.js';
import {
  ObservadorAuditoria,
  ObservadorCorreoVerificacion
} from './patterns/observer/ObservadoresAuth.js';
import { EstrategiaCorreo } from './patterns/strategy/EstrategiaCorreo.js';
import { EstrategiaFacebook } from './patterns/strategy/EstrategiaFacebook.js';
import { EstrategiaGoogle } from './patterns/strategy/EstrategiaGoogle.js';
import { CuentaRepository } from './repositories/CuentaRepository.js';
import { IdentidadOAuthRepository } from './repositories/IdentidadOAuthRepository.js';
import { OAuthEstadoCodigoRepository } from './repositories/OAuthEstadoCodigoRepository.js';
import { VerificacionRepository } from './repositories/VerificacionRepository.js';
import { crearAuthRoutes } from './routes/authRoutes.js';
import { AuthService } from './services/AuthService.js';
import { EmailService } from './services/EmailService.js';

export function crearApp(dependenciasPersonalizadas = {}) {
  const app = express();

  const origenes =
    env.corsOrigin === '*'
      ? '*'
      : env.corsOrigin
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean);

  app.use(
    cors({
      origin: origenes,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json({ limit: '1mb' }));

  // Composicion de dependencias y patrones
  const cuentaRepository = dependenciasPersonalizadas.cuentaRepository || new CuentaRepository();
  const identidadRepository =
    dependenciasPersonalizadas.identidadRepository || new IdentidadOAuthRepository();
  const verificacionRepository =
    dependenciasPersonalizadas.verificacionRepository || new VerificacionRepository();
  const oauthRepository =
    dependenciasPersonalizadas.oauthRepository || new OAuthEstadoCodigoRepository();
  const emailService = dependenciasPersonalizadas.emailService || new EmailService();

  const busEventos = new BusEventos();
  const observadorCorreo = new ObservadorCorreoVerificacion(emailService);
  const observadorAuditoria = new ObservadorAuditoria();
  busEventos.suscribir('CUENTA_REGISTRADA', observadorCorreo);
  busEventos.suscribir('VERIFICACION_REENVIADA', observadorCorreo);
  busEventos.suscribir('CUENTA_REGISTRADA', observadorAuditoria);
  busEventos.suscribir('CUENTA_VERIFICADA', observadorAuditoria);
  busEventos.suscribir('SESION_INICIADA', observadorAuditoria);
  busEventos.suscribir('SESION_OAUTH_EMITIDA', observadorAuditoria);

  const estrategias = {
    correo: new EstrategiaCorreo(cuentaRepository),
    google: new EstrategiaGoogle(new AdaptadorPerfilGoogle()),
    facebook: new EstrategiaFacebook(new AdaptadorPerfilFacebook())
  };

  const authService =
    dependenciasPersonalizadas.authService ||
    new AuthService({
      cuentaRepository,
      identidadRepository,
      verificacionRepository,
      oauthRepository,
      busEventos,
      estrategias
    });

  const authController = new AuthController(authService);

  app.get('/', (req, res) => {
    res.status(200).json({
      ok: true,
      servicio: 'srv-autenticacion',
      estado: 'activo',
      version: '1.0.0'
    });
  });

  app.use('/api/auth', crearAuthRoutes(authController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = crearApp();
export default app;
