# Evidencias de despliegue y pruebas

En esta carpeta se deben almacenar las capturas de pantalla requeridas para la entrega (sin mostrar secretos ni claves privadas):

1. Despliegue de `srv-autenticacion` con la rama `srv-autenticacion` en Render o Vercel.
2. Despliegue de `srv-gestion` con la rama `srv-gestion` en Render o Vercel.
3. Despliegue de `srv-reportes` con la rama `srv-reportes` en Render o Vercel.
4. Registro de usuario y correo de verificación recibido en bandeja real (EmailJS).
5. Inicio de sesión con Google (OAuth 2.0) y vista `/api/auth/oauth/resultado`.
6. Inicio de sesión con Facebook (OAuth 2.0) y vista `/api/auth/oauth/resultado`.
7. Una operación exitosa por cada recurso en `srv-gestion` (personas, teléfonos, redes sociales, perfiles sociales).
8. Respuestas de error controladas (`400`, `401`, `403`, `404`, `409`, `502/503`).
9. Descarga del reporte PDF desde `srv-reportes` desplegado.
