import PDFDocument from 'pdfkit';

function formatearFechaHoraColombia(fecha) {
  return new Intl.DateTimeFormat('es-CO', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(fecha);
}

/**
 * Producto concreto del Factory Method: generador de PDF usando pdfkit.
 */
export class GeneradorReportePdfKit {
  async generar(datosReporte) {
    return new Promise((resolve, reject) => {
      try {
        const doc = new PDFDocument({
          size: 'LETTER',
          margins: { top: 45, bottom: 55, left: 45, right: 45 },
          bufferPages: true,
          info: {
            Title: datosReporte.titulo,
            Author: datosReporte.solicitadoPor
          }
        });

        const chunks = [];
        doc.on('data', (chunk) => chunks.push(chunk));
        doc.on('end', () => resolve(Buffer.concat(chunks)));
        doc.on('error', reject);

        const anchoUtil = doc.page.width - doc.page.margins.left - doc.page.margins.right;
        const xInicio = doc.page.margins.left;
        const limiteInferior = doc.page.height - doc.page.margins.bottom - 26;

        // Encabezado principal
        doc
          .fillColor('#0F172A')
          .font('Helvetica-Bold')
          .fontSize(18)
          .text(datosReporte.titulo, xInicio, doc.y, { width: anchoUtil });

        doc.moveDown(0.4);

        // Tarjeta de metadatos
        const metaY = doc.y;
        const metaAlto = 56;
        doc
          .save()
          .roundedRect(xInicio, metaY, anchoUtil, metaAlto, 6)
          .fillAndStroke('#F1F5F9', '#CBD5E1')
          .restore();

        doc
          .fillColor('#334155')
          .font('Helvetica')
          .fontSize(9.5)
          .text(
            `Fecha y hora de generación: ${formatearFechaHoraColombia(datosReporte.fechaGeneracion)}`,
            xInicio + 12,
            metaY + 10,
            { width: anchoUtil - 24 }
          )
          .text(`Solicitado por: ${datosReporte.solicitadoPor}`, xInicio + 12, metaY + 24, {
            width: anchoUtil - 24
          })
          .font('Helvetica-Bold')
          .text(`Total de personas activas: ${datosReporte.totalPersonas}`, xInicio + 12, metaY + 38, {
            width: anchoUtil - 24
          });

        doc.y = metaY + metaAlto + 16;

        if (datosReporte.totalPersonas === 0) {
          const cajaY = doc.y;
          doc
            .save()
            .roundedRect(xInicio, cajaY, anchoUtil, 54, 6)
            .fillAndStroke('#FEFCE8', '#FDE047')
            .restore();
          doc
            .fillColor('#713F12')
            .font('Helvetica-Bold')
            .fontSize(11)
            .text('No hay personas registradas activas en el sistema.', xInicio + 14, cajaY + 20, {
              width: anchoUtil - 28,
              align: 'center'
            });
        } else {
          datosReporte.personas.forEach((persona, indice) => {
            const lineasTelefonos =
              persona.telefonos.length > 0
                ? persona.telefonos.map(
                    (t) => `• ${t.numero} (${t.tipo}) - ${t.activo ? 'Activo' : 'Inactivo'}`
                  )
                : ['• Sin registros'];

            const lineasPerfiles =
              persona.perfilesSociales.length > 0
                ? persona.perfilesSociales.map(
                    (p) => `• ${p.redSocialNombre || `Red #${p.redSocialId}`}: ${p.urlPerfil}`
                  )
                : ['• Sin registros'];

            const infoBasica = `Fecha de nacimiento: ${persona.fechaNacimiento}   |   Edad: ${persona.edad} años   |   Ciudad: ${persona.ciudad}`;

            // Medir altura real de la tarjeta para evitar cortes entre paginas
            const anchoTexto = anchoUtil - 24;
            doc.font('Helvetica-Bold').fontSize(11);
            const altoNombre = doc.heightOfString(`${indice + 1}. ${persona.nombreCompleto}`, {
              width: anchoTexto
            });

            doc.font('Helvetica').fontSize(9.5);
            const altoInfo = doc.heightOfString(infoBasica, { width: anchoTexto });

            const altoTelefonos =
              15 +
              lineasTelefonos.reduce(
                (acc, l) => acc + doc.heightOfString(l, { width: anchoTexto - 10 }) + 2,
                0
              );

            const altoPerfiles =
              15 +
              lineasPerfiles.reduce(
                (acc, l) => acc + doc.heightOfString(l, { width: anchoTexto - 10 }) + 2,
                0
              );

            const altoTarjeta = 14 + altoNombre + 4 + altoInfo + 8 + altoTelefonos + 6 + altoPerfiles + 10;

            if (doc.y + altoTarjeta > limiteInferior) {
              doc.addPage();
            }

            const yTarjeta = doc.y;
            doc
              .save()
              .roundedRect(xInicio, yTarjeta, anchoUtil, altoTarjeta, 6)
              .fillAndStroke('#FFFFFF', '#CBD5E1')
              .restore();

            let cursorY = yTarjeta + 10;

            doc
              .fillColor('#0F172A')
              .font('Helvetica-Bold')
              .fontSize(11)
              .text(`${indice + 1}. ${persona.nombreCompleto}`, xInicio + 12, cursorY, {
                width: anchoTexto
              });
            cursorY += altoNombre + 4;

            doc
              .fillColor('#475569')
              .font('Helvetica')
              .fontSize(9.5)
              .text(infoBasica, xInicio + 12, cursorY, { width: anchoTexto });
            cursorY += altoInfo + 8;

            doc
              .fillColor('#0F172A')
              .font('Helvetica-Bold')
              .fontSize(9.5)
              .text('Teléfonos:', xInicio + 12, cursorY, { width: anchoTexto });
            cursorY += 15;

            doc.fillColor('#334155').font('Helvetica').fontSize(9.5);
            for (const linea of lineasTelefonos) {
              const h = doc.heightOfString(linea, { width: anchoTexto - 10 });
              doc.text(linea, xInicio + 20, cursorY, { width: anchoTexto - 10 });
              cursorY += h + 2;
            }
            cursorY += 6;

            doc
              .fillColor('#0F172A')
              .font('Helvetica-Bold')
              .fontSize(9.5)
              .text('Perfiles sociales:', xInicio + 12, cursorY, { width: anchoTexto });
            cursorY += 15;

            doc.fillColor('#334155').font('Helvetica').fontSize(9.5);
            for (const linea of lineasPerfiles) {
              const h = doc.heightOfString(linea, { width: anchoTexto - 10 });
              doc.text(linea, xInicio + 20, cursorY, { width: anchoTexto - 10 });
              cursorY += h + 2;
            }

            doc.y = yTarjeta + altoTarjeta + 10;
          });
        }

        // Numeracion de paginas ("Página X de Y") en todas las paginas generadas
        const rango = doc.bufferedPageRange();
        const totalPaginas = rango.count;
        for (let i = rango.start; i < rango.start + totalPaginas; i++) {
          doc.switchToPage(i);
          const margenInferiorOriginal = doc.page.margins.bottom;
          doc.page.margins.bottom = 0;

          const yLinea = doc.page.height - margenInferiorOriginal - 14;
          const yTexto = doc.page.height - margenInferiorOriginal - 6;

          doc
            .save()
            .moveTo(xInicio, yLinea)
            .lineTo(xInicio + anchoUtil, yLinea)
            .strokeColor('#E2E8F0')
            .lineWidth(0.7)
            .stroke()
            .restore();

          doc
            .fillColor('#64748B')
            .font('Helvetica')
            .fontSize(8.5)
            .text(`Página ${i + 1} de ${totalPaginas}`, xInicio, yTexto, {
              width: anchoUtil,
              align: 'right',
              lineBreak: false
            });

          doc.page.margins.bottom = margenInferiorOriginal;
        }

        doc.end();
      } catch (error) {
        reject(error);
      }
    });
  }
}

/**
 * Patron Factory Method: instancia el generador de reporte segun el formato solicitado.
 */
export class GeneradorReporteFactory {
  static crear(formato = 'pdf') {
    const tipo = String(formato).toLowerCase();
    if (tipo === 'pdf') {
      return new GeneradorReportePdfKit();
    }
    throw new Error(`Formato de reporte no soportado: ${formato}`);
  }
}
