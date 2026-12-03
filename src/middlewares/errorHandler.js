import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    detalles: []
  });
}

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: 'Cuerpo JSON invalido',
      detalles: []
    });
  }

  if (err instanceof AppError && err.esOperacional) {
    logger.warn('Error operacional en peticion', {
      ruta: req.originalUrl,
      metodo: req.method,
      statusCode: err.statusCode,
      error: err.message
    });
    return res.status(err.statusCode).json({
      error: err.message,
      detalles: err.detalles || []
    });
  }

  if (err?.code === '23505') {
    return res.status(409).json({
      error: 'Registro duplicado',
      detalles: []
    });
  }

  if (err?.code === '23503') {
    const esBorrado = req.method === 'DELETE';
    return res.status(esBorrado ? 409 : 400).json({
      error: esBorrado
        ? 'No se puede eliminar porque tiene registros asociados'
        : 'Referencia a registro inexistente',
      detalles: []
    });
  }

  logger.error('Error interno no previsto', {
    ruta: req.originalUrl,
    metodo: req.method,
    mensaje: err?.message,
    stack: err?.stack
  });

  return res.status(500).json({
    error: 'Error interno del servidor',
    detalles: []
  });
}
