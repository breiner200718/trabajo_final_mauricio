export class AppError extends Error {
  constructor(mensaje, statusCode = 500, detalles = []) {
    super(mensaje);
    this.name = this.constructor.name;
    this.statusCode = statusCode;
    this.detalles = Array.isArray(detalles) ? detalles : [detalles];
    this.esOperacional = true;
  }
}

export class BadRequestError extends AppError {
  constructor(mensaje = 'Solicitud invalida', detalles = []) {
    super(mensaje, 400, detalles);
  }
}

export class UnauthorizedError extends AppError {
  constructor(mensaje = 'No autorizado', detalles = []) {
    super(mensaje, 401, detalles);
  }
}

export class ForbiddenError extends AppError {
  constructor(mensaje = 'Acceso denegado', detalles = []) {
    super(mensaje, 403, detalles);
  }
}

export class NotFoundError extends AppError {
  constructor(mensaje = 'Recurso no encontrado', detalles = []) {
    super(mensaje, 404, detalles);
  }
}

export class ConflictError extends AppError {
  constructor(mensaje = 'Conflicto con un registro existente', detalles = []) {
    super(mensaje, 409, detalles);
  }
}

export class ExternalServiceError extends AppError {
  constructor(mensaje = 'Error al comunicarse con un servicio externo', statusCode = 502, detalles = []) {
    super(mensaje, statusCode, detalles);
  }
}
