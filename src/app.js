import express from 'express';
import cors from 'cors';
import { env } from './config/env.js';
import { ReporteController } from './controllers/ReporteController.js';
import { errorHandler, notFoundHandler } from './middlewares/errorHandler.js';
import {
  ClienteHttpBase,
  ClienteHttpConReintentosDecorator
} from './patterns/decorator/ClienteHttpDecorator.js';
import { ReportePersonasFacade } from './patterns/facade/ReportePersonasFacade.js';
import { crearReporteRoutes } from './routes/reporteRoutes.js';
import { ReporteService } from './services/ReporteService.js';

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
      methods: ['GET', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization']
    })
  );
  app.use(express.json({ limit: '1mb' }));

  const clienteBase = new ClienteHttpBase(env.gestionTimeoutMs);
  const clienteHttp =
    dependenciasPersonalizadas.clienteHttp ||
    new ClienteHttpConReintentosDecorator(clienteBase, {
      maxReintentos: env.gestionMaxRetries,
      esperaBaseMs: 1000
    });

  const facade =
    dependenciasPersonalizadas.facade ||
    new ReportePersonasFacade(clienteHttp, env.gestionServiceUrl);
  const reporteService =
    dependenciasPersonalizadas.reporteService || new ReporteService(facade);
  const reporteController = new ReporteController(reporteService);

  app.get('/', (req, res) => {
    res.status(200).json({
      ok: true,
      servicio: 'srv-reportes',
      estado: 'activo',
      version: '1.0.0'
    });
  });

  app.use('/api/reportes', crearReporteRoutes(reporteController));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = crearApp();
export default app;
