import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';

export function crearReporteRoutes(reporteController) {
  const router = Router();

  router.get('/personas', authMiddleware, reporteController.descargarPdfPersonas);

  return router;
}
