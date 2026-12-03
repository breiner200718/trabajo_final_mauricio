import { BadRequestError, NotFoundError } from '../utils/appError.js';
import {
  crearCadenaValidacionPerfilSocial,
  crearCadenaValidacionPersona,
  crearCadenaValidacionRedSocial,
  crearCadenaValidacionTelefono,
  validarIdPositivo
} from '../patterns/chain/ValidadorGestionChain.js';

export class UsuarioService {
  #usuarioRepository;

  constructor(usuarioRepository) {
    this.#usuarioRepository = usuarioRepository;
  }

  async listar() {
    const lista = await this.#usuarioRepository.listarActivosConDetalle();
    return lista.map((u) => u.toJSON());
  }

  async obtenerPorId(idParam) {
    const id = validarIdPositivo(idParam, 'id');
    const usuario = await this.#usuarioRepository.buscarActivoPorIdConDetalle(id);
    if (!usuario) {
      throw new NotFoundError('Persona no encontrada');
    }
    return usuario.toJSON();
  }

  async crear(body) {
    const datos = crearCadenaValidacionPersona().manejar({ ...body });
    const creado = await this.#usuarioRepository.crear(datos);
    return creado.toJSON();
  }

  async actualizar(idParam, body) {
    const id = validarIdPositivo(idParam, 'id');
    const datos = crearCadenaValidacionPersona().manejar({ ...body });
    const actualizado = await this.#usuarioRepository.actualizar(id, datos);
    if (!actualizado) {
      throw new NotFoundError('Persona no encontrada');
    }
    return actualizado.toJSON();
  }

  async eliminar(idParam) {
    const id = validarIdPositivo(idParam, 'id');
    const eliminado = await this.#usuarioRepository.borradoLogico(id);
    if (!eliminado) {
      throw new NotFoundError('Persona no encontrada');
    }
    return { mensaje: 'Persona eliminada logicamente (estado = 0)', id };
  }
}

export class TelefonoService {
  #telefonoRepository;
  #usuarioRepository;

  constructor(telefonoRepository, usuarioRepository) {
    this.#telefonoRepository = telefonoRepository;
    this.#usuarioRepository = usuarioRepository;
  }

  async listar() {
    const lista = await this.#telefonoRepository.listarTodos();
    return lista.map((t) => t.toJSON());
  }

  async listarPorUsuario(usuarioIdParam) {
    const usuarioId = validarIdPositivo(usuarioIdParam, 'usuarioId');
    const existe = await this.#usuarioRepository.existeActivo(usuarioId);
    if (!existe) {
      throw new NotFoundError('Persona no encontrada');
    }
    const lista = await this.#telefonoRepository.listarPorUsuario(usuarioId);
    return lista.map((t) => t.toJSON());
  }

  async crear(body) {
    const datos = crearCadenaValidacionTelefono().manejar({ ...body });
    const existe = await this.#usuarioRepository.existeActivo(datos.usuarioId);
    if (!existe) {
      throw new BadRequestError('La persona referenciada no existe o esta inactiva', [
        'usuarioId: referencia inexistente'
      ]);
    }
    const creado = await this.#telefonoRepository.crear(datos);
    return creado.toJSON();
  }

  async actualizar(idParam, body) {
    const id = validarIdPositivo(idParam, 'id');
    const actual = await this.#telefonoRepository.buscarPorId(id);
    if (!actual) {
      throw new NotFoundError('Telefono no encontrado');
    }

    const entrada = {
      usuarioId: body?.usuarioId ?? body?.usuario_id ?? actual.usuarioId,
      ...body
    };
    const datos = crearCadenaValidacionTelefono().manejar(entrada);

    const existe = await this.#usuarioRepository.existeActivo(datos.usuarioId);
    if (!existe) {
      throw new BadRequestError('La persona referenciada no existe o esta inactiva', [
        'usuarioId: referencia inexistente'
      ]);
    }

    const actualizado = await this.#telefonoRepository.actualizar(id, datos);
    return actualizado.toJSON();
  }

  async eliminar(idParam) {
    const id = validarIdPositivo(idParam, 'id');
    const eliminado = await this.#telefonoRepository.eliminar(id);
    if (!eliminado) {
      throw new NotFoundError('Telefono no encontrado');
    }
    return { mensaje: 'Telefono eliminado correctamente', id };
  }
}

export class RedSocialService {
  #redSocialRepository;

  constructor(redSocialRepository) {
    this.#redSocialRepository = redSocialRepository;
  }

  async listar() {
    const lista = await this.#redSocialRepository.listarTodas();
    return lista.map((r) => r.toJSON());
  }

  async crear(body) {
    const datos = crearCadenaValidacionRedSocial().manejar({ ...body });
    const creada = await this.#redSocialRepository.crear(datos);
    return creada.toJSON();
  }

  async actualizar(idParam, body) {
    const id = validarIdPositivo(idParam, 'id');
    const datos = crearCadenaValidacionRedSocial().manejar({ ...body });
    const actualizada = await this.#redSocialRepository.actualizar(id, datos);
    if (!actualizada) {
      throw new NotFoundError('Red social no encontrada');
    }
    return actualizada.toJSON();
  }

  async eliminar(idParam) {
    const id = validarIdPositivo(idParam, 'id');
    const eliminada = await this.#redSocialRepository.eliminar(id);
    if (!eliminada) {
      throw new NotFoundError('Red social no encontrada');
    }
    return { mensaje: 'Red social eliminada correctamente', id };
  }
}

export class PerfilSocialService {
  #perfilSocialRepository;
  #usuarioRepository;
  #redSocialRepository;

  constructor(perfilSocialRepository, usuarioRepository, redSocialRepository) {
    this.#perfilSocialRepository = perfilSocialRepository;
    this.#usuarioRepository = usuarioRepository;
    this.#redSocialRepository = redSocialRepository;
  }

  async listar() {
    const lista = await this.#perfilSocialRepository.listarTodos();
    return lista.map((p) => p.toJSON());
  }

  async listarPorUsuario(usuarioIdParam) {
    const usuarioId = validarIdPositivo(usuarioIdParam, 'usuarioId');
    const existe = await this.#usuarioRepository.existeActivo(usuarioId);
    if (!existe) {
      throw new NotFoundError('Persona no encontrada');
    }
    const lista = await this.#perfilSocialRepository.listarPorUsuario(usuarioId);
    return lista.map((p) => p.toJSON());
  }

  async crear(body) {
    const datos = crearCadenaValidacionPerfilSocial(true).manejar({ ...body });
    const [existeUsuario, redSocial] = await Promise.all([
      this.#usuarioRepository.existeActivo(datos.usuarioId),
      this.#redSocialRepository.buscarPorId(datos.redSocialId)
    ]);

    if (!existeUsuario) {
      throw new BadRequestError('La persona referenciada no existe o esta inactiva', [
        'usuarioId: referencia inexistente'
      ]);
    }
    if (!redSocial) {
      throw new BadRequestError('La red social referenciada no existe', [
        'redSocialId: referencia inexistente'
      ]);
    }

    const creado = await this.#perfilSocialRepository.crear(datos);
    return { ...creado.toJSON(), redSocialNombre: redSocial.nombre };
  }

  async actualizar(redSocialIdParam, usuarioIdParam, body) {
    const redSocialId = validarIdPositivo(redSocialIdParam, 'redSocialId');
    const usuarioId = validarIdPositivo(usuarioIdParam, 'usuarioId');
    const datos = crearCadenaValidacionPerfilSocial(false).manejar({ ...body });

    const actualizado = await this.#perfilSocialRepository.actualizar(redSocialId, usuarioId, datos);
    if (!actualizado) {
      throw new NotFoundError('Perfil social no encontrado');
    }
    return actualizado.toJSON();
  }

  async eliminar(redSocialIdParam, usuarioIdParam) {
    const redSocialId = validarIdPositivo(redSocialIdParam, 'redSocialId');
    const usuarioId = validarIdPositivo(usuarioIdParam, 'usuarioId');
    const eliminado = await this.#perfilSocialRepository.eliminar(redSocialId, usuarioId);
    if (!eliminado) {
      throw new NotFoundError('Perfil social no encontrado');
    }
    return { mensaje: 'Perfil social eliminado correctamente', redSocialId, usuarioId };
  }
}
