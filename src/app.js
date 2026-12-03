import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import {
  PerfilSocialController,
  RedSocialController,
  TelefonoController,
  UsuarioController
} from './controllers/GestionControllers.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import { PerfilSocialRepository } from './repositories/PerfilSocialRepository.js';
import { RedSocialRepository } from './repositories/RedSocialRepository.js';
import { TelefonoRepository } from './repositories/TelefonoRepository.js';
import { UsuarioRepository } from './repositories/UsuarioRepository.js';
import { crearGestionRoutes } from './routes/gestionRoutes.js';
import {
  PerfilSocialService,
  RedSocialService,
  TelefonoService,
  UsuarioService
} from './services/GestionServices.js';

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

  const usuarioRepository =
    dependenciasPersonalizadas.usuarioRepository || new UsuarioRepository();
  const telefonoRepository =
    dependenciasPersonalizadas.telefonoRepository || new TelefonoRepository();
  const redSocialRepository =
    dependenciasPersonalizadas.redSocialRepository || new RedSocialRepository();
  const perfilSocialRepository =
    dependenciasPersonalizadas.perfilSocialRepository || new PerfilSocialRepository();

  const usuarioService = new UsuarioService(usuarioRepository);
  const telefonoService = new TelefonoService(telefonoRepository, usuarioRepository);
  const redSocialService = new RedSocialService(redSocialRepository);
  const perfilSocialService = new PerfilSocialService(
    perfilSocialRepository,
    usuarioRepository,
    redSocialRepository
  );

  const routes = crearGestionRoutes({
    usuarioController: new UsuarioController(usuarioService),
    telefonoController: new TelefonoController(telefonoService),
    redSocialController: new RedSocialController(redSocialService),
    perfilSocialController: new PerfilSocialController(perfilSocialService)
  });

  app.get('/', (req, res) => {
    res.status(200).json({
      ok: true,
      servicio: 'srv-gestion',
      estado: 'activo',
      version: '1.0.0'
    });
  });

  app.use('/api', routes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = crearApp();
export default app;
