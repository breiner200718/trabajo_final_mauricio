export class ReporteService {
  #facade;

  constructor(facade) {
    this.#facade = facade;
  }

  async generarPdfPersonas({ authHeader, correoSolicitante }) {
    return this.#facade.generarReporte({
      authHeader,
      correoSolicitante,
      formato: 'pdf'
    });
  }
}
