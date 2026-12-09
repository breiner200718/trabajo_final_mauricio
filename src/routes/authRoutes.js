import { Router } from 'express';
import { authMiddleware } from '../middlewares/authMiddleware.js';

export function crearAuthRoutes(authController) {
  const router = Router();

  router.post('/registro', authController.registrar);
  router.post('/verificar', authController.verificar);
  router.get('/verificar', authController.verificar);
  router.post('/reenviar-verificacion', authController.reenviarVerificacion);
  router.post('/login', authController.login);

  router.get('/google', authController.googleIniciar);
  router.get('/google/callback', authController.googleCallback);

  router.get('/facebook', authController.facebookIniciar);
  router.get('/facebook/callback', authController.facebookCallback);

  router.post('/oauth/token', authController.oauthToken);
  router.get('/oauth/resultado', authController.oauthResultado);
  router.get('/proveedores', authController.proveedores);

  router.get('/perfil', authMiddleware, authController.perfil);

  return router;
}
