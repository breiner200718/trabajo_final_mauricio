import { env } from '../../config/env.js';
import { DatosReportePersonal, ReportePersonaItem } from '../../models/DatosReportePersonal.js';
import { GeneradorReporteFactory } from '../factory/GeneradorReporteFactory.js';

/**
 * Patron Facade: unifica la consulta a srv-gestion, la consolidacion de datos
 * de personas, telefonos y perfiles sociales, y la generacion del archivo PDF.
 */
export class ReportePersonasFacade {
  #clienteHttp;
  #gestionUrl;

  constructor(clienteHttp, gestionUrl = env.gestionServiceUrl) {
    this.#clienteHttp = clienteHttp;
    this.#gestionUrl = gestionUrl.replace(/\/+$/, '');
  }

  async generarReporte({ authHeader, correoSolicitante, formato = 'pdf' }) {
    const headers = { Authorization: authHeader };

    // Consultar personas, telefonos, perfiles y redes para asegurar datos completos y unidos
    const [respUsuarios, respTelefonos, respPerfiles, respRedes] = await Promise.all([
      this.#clienteHttp.obtenerJson(`${this.#gestionUrl}/api/usuarios`, headers),
      this.#clienteHttp.obtenerJson(`${this.#gestionUrl}/api/telefonos`, headers),
      this.#clienteHttp.obtenerJson(`${this.#gestionUrl}/api/perfiles-sociales`, headers),
      this.#clienteHttp.obtenerJson(`${this.#gestionUrl}/api/redes-sociales`, headers)
    ]);

    const usuarios = Array.isArray(respUsuarios?.usuarios) ? respUsuarios.usuarios : [];
    const telefonos = Array.isArray(respTelefonos?.telefonos) ? respTelefonos.telefonos : [];
    const perfiles = Array.isArray(respPerfiles?.perfilesSociales)
      ? respPerfiles.perfilesSociales
      : [];
    const redes = Array.isArray(respRedes?.redesSociales) ? respRedes.redesSociales : [];

    const mapaRedes = new Map(redes.map((r) => [r.id, r.nombre]));

    const telefonosPorUsuario = new Map();
    for (const tel of telefonos) {
      if (!telefonosPorUsuario.has(tel.usuarioId)) {
        telefonosPorUsuario.set(tel.usuarioId, []);
      }
      telefonosPorUsuario.get(tel.usuarioId).push(tel);
    }

    const perfilesPorUsuario = new Map();
    for (const perf of perfiles) {
      if (!perfilesPorUsuario.has(perf.usuarioId)) {
        perfilesPorUsuario.set(perf.usuarioId, []);
      }
      perfilesPorUsuario.get(perf.usuarioId).push({
        ...perf,
        redSocialNombre: perf.redSocialNombre || mapaRedes.get(perf.redSocialId) || `Red #${perf.redSocialId}`
      });
    }

    const items = usuarios.map((u) => {
      const tels =
        Array.isArray(u.telefonos) && u.telefonos.length > 0
          ? u.telefonos
          : telefonosPorUsuario.get(u.id) || [];
      const perfs =
        Array.isArray(u.perfilesSociales) && u.perfilesSociales.length > 0
          ? u.perfilesSociales.map((p) => ({
              ...p,
              redSocialNombre:
                p.redSocialNombre || mapaRedes.get(p.redSocialId) || `Red #${p.redSocialId}`
            }))
          : perfilesPorUsuario.get(u.id) || [];

      const nombreCompleto =
        u.nombreCompleto ||
        [u.primerNombre, u.segundoNombre, u.primerApellido, u.segundoApellido]
          .filter(Boolean)
          .join(' ');

      return new ReportePersonaItem({
        id: u.id,
        nombreCompleto,
        fechaNacimiento: u.fechaNacimiento,
        edad: u.edad,
        ciudad: u.ciudad,
        telefonos: tels,
        perfilesSociales: perfs
      });
    });

    const datosReporte = new DatosReportePersonal({
      titulo: 'Reporte General de Personal',
      fechaGeneracion: new Date(),
      solicitadoPor: correoSolicitante,
      personas: items
    });

    const generador = GeneradorReporteFactory.crear(formato);
    const buffer = await generador.generar(datosReporte);

    return { buffer, datosReporte };
  }
}
