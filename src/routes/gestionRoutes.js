import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';

export function crearGestionRoutes({
  usuarioController,
  telefonoController,
  redSocialController,
  perfilSocialController
}) {
  const router = Router();

  // Todas las rutas de gestion de personal exigen token JWT valido
  router.use(authMiddleware);

  // Personas (USUARIO)
  router.get('/usuarios', usuarioController.listar);
  router.get('/usuarios/:id', usuarioController.obtenerPorId);
  router.post('/usuarios', usuarioController.crear);
  router.put('/usuarios/:id', usuarioController.actualizar);
  router.delete('/usuarios/:id', usuarioController.eliminar);

  // Telefonos
  router.get('/telefonos', telefonoController.listar);
  router.get('/telefonos/usuario/:usuarioId', telefonoController.listarPorUsuario);
  router.post('/telefonos', telefonoController.crear);
  router.put('/telefonos/:id', telefonoController.actualizar);
  router.delete('/telefonos/:id', telefonoController.eliminar);

  // Redes sociales
  router.get('/redes-sociales', redSocialController.listar);
  router.post('/redes-sociales', redSocialController.crear);
  router.put('/redes-sociales/:id', redSocialController.actualizar);
  router.delete('/redes-sociales/:id', redSocialController.eliminar);

  // Perfiles sociales
  router.get('/perfiles-sociales', perfilSocialController.listar);
  router.get('/perfiles-sociales/usuario/:usuarioId', perfilSocialController.listarPorUsuario);
  router.post('/perfiles-sociales', perfilSocialController.crear);
  router.put('/perfiles-sociales/:redSocialId/:usuarioId', perfilSocialController.actualizar);
  router.delete('/perfiles-sociales/:redSocialId/:usuarioId', perfilSocialController.eliminar);

  return router;
}
