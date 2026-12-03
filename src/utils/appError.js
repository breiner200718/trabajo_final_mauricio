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

export class UpstreamServiceError extends AppError {
  constructor(
    mensaje = 'No fue posible obtener los datos desde el servicio de gestion de personal',
    statusCode = 502,
    detalles = []
  ) {
    super(mensaje, statusCode, detalles);
  }
}
