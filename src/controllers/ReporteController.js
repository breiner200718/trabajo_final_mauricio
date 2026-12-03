function fechaColombiaHoyISO() {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(new Date());

  const year = partes.find((p) => p.type === 'year')?.value;
  const month = partes.find((p) => p.type === 'month')?.value;
  const day = partes.find((p) => p.type === 'day')?.value;
  return `${year}-${month}-${day}`;
}

export class ReporteController {
  #reporteService;

  constructor(reporteService) {
    this.#reporteService = reporteService;
  }

  descargarPdfPersonas = async (req, res, next) => {
    try {
      const { buffer } = await this.#reporteService.generarPdfPersonas({
        authHeader: req.authHeader,
        correoSolicitante: req.usuario.correo
      });

      const fecha = fechaColombiaHoyISO();
      const nombreArchivo = `reporte_personas_${fecha}.pdf`;

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${nombreArchivo}"`);
      res.setHeader('Content-Length', String(buffer.length));
      return res.status(200).send(buffer);
    } catch (error) {
      return next(error);
    }
  };
}
