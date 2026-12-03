export class UsuarioController {
  #service;

  constructor(service) {
    this.#service = service;
  }

  listar = async (req, res, next) => {
    try {
      const usuarios = await this.#service.listar();
      return res.status(200).json({ usuarios });
    } catch (error) {
      return next(error);
    }
  };

  obtenerPorId = async (req, res, next) => {
    try {
      const usuario = await this.#service.obtenerPorId(req.params.id);
      return res.status(200).json({ usuario });
    } catch (error) {
      return next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const usuario = await this.#service.crear(req.body);
      return res.status(201).json({ usuario });
    } catch (error) {
      return next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const usuario = await this.#service.actualizar(req.params.id, req.body);
      return res.status(200).json({ usuario });
    } catch (error) {
      return next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#service.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };
}

export class TelefonoController {
  #service;

  constructor(service) {
    this.#service = service;
  }

  listar = async (req, res, next) => {
    try {
      const telefonos = await this.#service.listar();
      return res.status(200).json({ telefonos });
    } catch (error) {
      return next(error);
    }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      const telefonos = await this.#service.listarPorUsuario(req.params.usuarioId);
      return res.status(200).json({ telefonos });
    } catch (error) {
      return next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const telefono = await this.#service.crear(req.body);
      return res.status(201).json({ telefono });
    } catch (error) {
      return next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const telefono = await this.#service.actualizar(req.params.id, req.body);
      return res.status(200).json({ telefono });
    } catch (error) {
      return next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#service.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };
}

export class RedSocialController {
  #service;

  constructor(service) {
    this.#service = service;
  }

  listar = async (req, res, next) => {
    try {
      const redesSociales = await this.#service.listar();
      return res.status(200).json({ redesSociales });
    } catch (error) {
      return next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const redSocial = await this.#service.crear(req.body);
      return res.status(201).json({ redSocial });
    } catch (error) {
      return next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const redSocial = await this.#service.actualizar(req.params.id, req.body);
      return res.status(200).json({ redSocial });
    } catch (error) {
      return next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#service.eliminar(req.params.id);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };
}

export class PerfilSocialController {
  #service;

  constructor(service) {
    this.#service = service;
  }

  listar = async (req, res, next) => {
    try {
      const perfilesSociales = await this.#service.listar();
      return res.status(200).json({ perfilesSociales });
    } catch (error) {
      return next(error);
    }
  };

  listarPorUsuario = async (req, res, next) => {
    try {
      const perfilesSociales = await this.#service.listarPorUsuario(req.params.usuarioId);
      return res.status(200).json({ perfilesSociales });
    } catch (error) {
      return next(error);
    }
  };

  crear = async (req, res, next) => {
    try {
      const perfilSocial = await this.#service.crear(req.body);
      return res.status(201).json({ perfilSocial });
    } catch (error) {
      return next(error);
    }
  };

  actualizar = async (req, res, next) => {
    try {
      const perfilSocial = await this.#service.actualizar(
        req.params.redSocialId,
        req.params.usuarioId,
        req.body
      );
      return res.status(200).json({ perfilSocial });
    } catch (error) {
      return next(error);
    }
  };

  eliminar = async (req, res, next) => {
    try {
      const resultado = await this.#service.eliminar(req.params.redSocialId, req.params.usuarioId);
      return res.status(200).json(resultado);
    } catch (error) {
      return next(error);
    }
  };
}
