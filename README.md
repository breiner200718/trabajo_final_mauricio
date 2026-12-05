# Backend con Microservicios, OAuth 2.0 y Reportes en PDF

Sistema backend desarrollado en **Node.js (>= 20.12)** y **Express** con arquitectura de tres microservicios independientes desplegados en **Vercel**, base de datos **PostgreSQL en Supabase** (dos esquemas separados), autenticación con correo verificado (**EmailJS**), **OAuth 2.0 (Google y Facebook)**, autorización mediante **JWT (HS256)** y generación de reportes en **PDF** con **pdfkit**.

### URLs Públicas en Producción (Vercel)
- **Autenticación (`srv-autenticacion`):** https://srv-autenticacion.vercel.app
- **Gestión de personal (`srv-gestion`):** https://srv-gestion.vercel.app
- **Reportes en PDF (`srv-reportes`):** https://srv-reportes.vercel.app

---

## 1. Arquitectura General

```mermaid
flowchart LR
  Cliente["App React Native / Postman"] -->|"HTTPS + JWT"| Auth["1. srv-autenticacion<br/>Rama: srv-autenticacion<br/>Puerto local: 3001"]
  Cliente -->|"HTTPS + JWT"| Gestion["2. srv-gestion<br/>Rama: srv-gestion<br/>Puerto local: 3000"]
  Cliente -->|"HTTPS + JWT"| Reportes["3. srv-reportes<br/>Rama: srv-reportes<br/>Puerto local: 3002"]
  Auth -->|"SQL"| DBAuth[("Supabase<br/>Esquema: authentication")]
  Auth -->|"HTTPS / SDK"| Externos["Google · Facebook · EmailJS"]
  Gestion -->|"SQL"| DBGestion[("Supabase<br/>Esquema: personal_management")]
  Reportes -->|"HTTPS + Bearer JWT"| Gestion
```

### Microservicios, Ramas y Despliegue

| Microservicio | Rama Git | Puerto local | Base de datos / Esquema | Plataforma | URL Pública |
| :--- | :--- | :---: | :--- | :--- | :--- |
| Documentación y SQL | `main` | — | Scripts en `parametrization/` | No se despliega | — |
| Autenticación | `srv-autenticacion` | `3001` | Supabase · `authentication` | Vercel | `https://srv-autenticacion.vercel.app` |
| Gestión de personal | `srv-gestion` | `3000` | Supabase · `personal_management` | Vercel | `https://srv-gestion.vercel.app` |
| Reportes en PDF | `srv-reportes` | `3002` | Sin base de datos propia | Vercel | `https://srv-reportes.vercel.app` |

> Cada microservicio vive en una rama huérfana independiente (`srv-autenticacion`, `srv-gestion`, `srv-reportes`) con `package.json`, `.env.example`, `.gitignore`, `vercel.json` y `src/` en la raíz. Nunca comparten tablas ni se fusionan entre sí.

---

## 2. Paquete utilizado para el Reporte PDF

- **Paquete:** `pdfkit` (`^0.15.1`), declarado en `dependencies` del `package.json` de la rama `srv-reportes`.
- **Comando de instalación:**
  ```bash
  npm install pdfkit
  ```
- **Justificación:** genera el PDF en memoria (`Buffer`) sin depender de binarios externos ni navegadores headless (como Chromium en Puppeteer), soporta paginación exacta (`bufferPages: true` → `Página X de Y`), caracteres en español (`á, é, í, ó, ú, ñ`) y responde directamente el flujo binario con encabezados `Content-Type: application/pdf` y `Content-Disposition: attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`.

---

## 3. Patrones de Diseño Implementados

| Patrón | Servicio y Archivo | Problema que resuelve | Justificación |
| :--- | :--- | :--- | :--- |
| **Strategy** | `srv-autenticacion`: `src/patterns/strategy/EstrategiaAutenticacion.js`, `EstrategiaCorreo.js`, `EstrategiaGoogle.js`, `EstrategiaFacebook.js` | Encapsular flujos distintos de autenticación (correo/contraseña, Google OAuth, Facebook OAuth) sin condicionales gigantes. | Permite intercambiar o agregar métodos de ingreso manteniendo un contrato uniforme en `AuthService`. |
| **Adapter** | `srv-autenticacion`: `src/patterns/adapter/AdaptadorPerfilGoogle.js`, `AdaptadorPerfilFacebook.js`, `PerfilOAuthNormalizado.js` | Google y Facebook devuelven estructuras JSON diferentes (`sub` vs `id`, campos distintos). | Convierte ambos formatos externos a `PerfilOAuthNormalizado` antes de crear o vincular cuentas. |
| **Observer** | `srv-autenticacion`: `src/patterns/observer/BusEventos.js`, `ObservadoresAuth.js` | Desacoplar el registro/reenvío del envío de correos por EmailJS y el registro de auditoría. | Si el envío del correo falla, el bus captura el error sin detener la respuesta HTTP e informa al usuario. |
| **Repository** | `srv-autenticacion` (`src/repositories/*.js`) y `srv-gestion` (`src/repositories/*.js`) | Aislar todas las consultas SQL parametrizadas de PostgreSQL fuera de controladores y modelos. | Mantiene la separación de capas (`modelos` sin `req`/`res` ni SQL, `controladores` sin SQL). |
| **Chain of Responsibility** | `srv-autenticacion` (`src/patterns/chain/ValidadorAuthChain.js`) y `srv-gestion` (`src/patterns/chain/ValidadorGestionChain.js`) | Validar obligatorios, normalización, reglas de formato y reglas de negocio paso a paso. | Estandariza errores `400` detallando cada campo inválido antes de ejecutar la lógica de negocio. |
| **Singleton** | Los 3 servicios: `src/config/database.js` (`DatabaseConnection`) y `src/utils/logger.js` (`Logger`) | Evitar múltiples pools de conexiones a Supabase y múltiples instancias de logger por petición. | Reutiliza una sola instancia del pool `postgres` (con `prepare: false` y SSL) y logger JSON estructurado. |
| **Facade** | `srv-reportes`: `src/patterns/facade/ReportePersonasFacade.js` | Orquestar la consulta paralela a `srv-gestion`, unión de teléfonos/perfiles y generación del PDF. | Simplifica `ReporteService` exponiendo un único método `generarReporte(...)`. |
| **Factory Method** | `srv-reportes`: `src/patterns/factory/GeneradorReporteFactory.js` | Instanciar el generador de documentos según el formato pedido (`pdf`). | Desacopla la fachada de `pdfkit` y facilita agregar futuros formatos (ej. CSV/Excel). |
| **Decorator** | `srv-reportes`: `src/patterns/decorator/ClienteHttpDecorator.js` | Tolerar caídas transitorias o arranque en frío (~60s en Render gratuito) y medir latencias entre servicios. | Envuelve `ClienteHttpBase` agregando reintentos y logs de duración sin modificar el cliente base. |

---

## 4. Base de Datos en Supabase (PostgreSQL)

1. Cree un proyecto en **Supabase**.
2. En **SQL Editor**, ejecute en orden los scripts de la carpeta `parametrization/` de la rama `main`:
   - `parametrization/01_authentication.sql` (crea el esquema `authentication`).
   - `parametrization/02_personal_management.sql` (crea el esquema `personal_management`).
   - `parametrization/03_seed_data.sql` (inserta redes sociales y personas ficticias de prueba).
3. Obtenga la cadena de conexión desde **Connect → Connection Pooler**:
   - **Render:** Session Mode, puerto `5432`.
   - **Vercel:** Transaction Mode, puerto `6543` (`prepare: false` ya viene configurado en `database.js`).
   - En ambos casos use SSL (`DB_SSL=true`).

---

## 5. Variables de Entorno

### `srv-autenticacion`
| Variable | Descripción |
| :--- | :--- |
| `PORT` / `SERVER_PORT` | Puerto del servidor (`3001` en local; automático en Render/Vercel). |
| `CORS_ORIGIN` | Orígenes permitidos (`*` o lista separada por comas). |
| `DATABASE_URL` | URI del Pooler de Supabase. |
| `DB_SSL` | `true` para conexiones cifradas a Supabase. |
| `JWT_SECRET` | Secreto compartido idéntico en los tres servicios para firmar HS256. |
| `JWT_EXPIRES_IN` | Duración del token (ej. `8h`). |
| `EMAILJS_SERVICE_ID` | ID del servicio en EmailJS. |
| `EMAILJS_TEMPLATE_ID` | ID de la plantilla de verificación en EmailJS. |
| `EMAILJS_PUBLIC_KEY` | Public Key de EmailJS. |
| `EMAILJS_PRIVATE_KEY` | Private Key de EmailJS (solo backend). |
| `VERIFICACION_EXPIRA_MINUTOS` | Vencimiento del código de correo (máx. `15`). |
| `VERIFICACION_MAX_INTENTOS` | Intentos permitidos por código (`5`). |
| `APP_REDIRECT_URL` | URL de retorno con código OAuth (`/api/auth/oauth/resultado` o `miapp://auth`). |
| `OAUTH_CODE_EXPIRA_MINUTOS` | Vencimiento del código OAuth de un solo uso (máx. `5`). |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_CALLBACK_URL` | Credenciales OAuth de Google Cloud Console. |
| `FACEBOOK_APP_ID`, `FACEBOOK_APP_SECRET`, `FACEBOOK_CALLBACK_URL` | Credenciales OAuth de Meta for Developers. |

### `srv-gestion`
| Variable | Descripción |
| :--- | :--- |
| `PORT` / `SERVER_PORT` | Puerto del servidor (`3000` en local). |
| `CORS_ORIGIN` | Orígenes permitidos. |
| `DATABASE_URL` | URI del Pooler de Supabase. |
| `DB_SSL` | `true`. |
| `JWT_SECRET` | Mismo secreto que `srv-autenticacion`. |

### `srv-reportes`
| Variable | Descripción |
| :--- | :--- |
| `PORT` / `SERVER_PORT` | Puerto del servidor (`3002` en local). |
| `CORS_ORIGIN` | Orígenes permitidos. |
| `JWT_SECRET` | Mismo secreto que `srv-autenticacion`. |
| `GESTION_SERVICE_URL` | URL pública HTTPS (o local) de `srv-gestion`, sin barra final. |
| `GESTION_TIMEOUT_MS` | Tiempo máximo de espera por intento en ms (`25000` recomendado para Render). |
| `GESTION_MAX_RETRIES` | Reintentos automáticos ante fallos transitorios (`2`). |

---

## 6. Configuración de Proveedores Externos

### EmailJS
1. Cree una cuenta en [EmailJS](https://www.emailjs.com/) y conecte un servicio de correo (por ejemplo Gmail).
2. Cree una plantilla de correo configurando:
   - **To Email:** `{{to_email}}`
   - **Contenido:** incluya `{{to_name}}`, `{{codigo}}` y `{{expira_minutos}}`.
3. En **Account → Security**, habilite **Allow EmailJS API for non-browser applications** (necesario para `@emailjs/nodejs`).
4. Copie `Service ID`, `Template ID`, `Public Key` y `Private Key` a las variables de entorno de `srv-autenticacion`.

### Google OAuth 2.0
1. En [Google Cloud Console](https://console.cloud.google.com/) cree credenciales **OAuth 2.0 Client ID (Web application)**.
2. Registre como **Authorized redirect URI**:
   - Local: `http://localhost:3001/api/auth/google/callback`
   - Producción: `https://srv-autenticacion.vercel.app/api/auth/google/callback`
3. Agregue los correos de prueba en **OAuth consent screen → Test users** si la app está en modo Testing.

### Facebook OAuth 2.0
1. En [Meta for Developers](https://developers.facebook.com/) cree una app con producto **Facebook Login**.
2. En **Facebook Login → Settings → Valid OAuth Redirect URIs**, registre:
   - Producción: `https://srv-autenticacion.vercel.app/api/auth/facebook/callback` (para local use túnel HTTPS si Facebook no acepta `http://localhost`).
3. En modo desarrollo, agregue los usuarios de prueba en **App Roles**.

---

## 7. Contrato de Endpoints (Listo para React Native y Postman)

Todos los errores en los tres microservicios responden JSON uniforme:
```json
{
  "error": "Mensaje descriptivo del error",
  "detalles": []
}
```
Todas las rutas protegidas reciben el encabezado `Authorization: Bearer <token>`.

### `srv-autenticacion`
| Método y Ruta | Auth | Entrada | Respuesta esperada |
| :--- | :---: | :--- | :--- |
| `GET /` | No | — | `200` estado activo |
| `POST /api/auth/registro` | No | `{ correo, password, nombre }` | `201` cuenta creada y envío de verificación (`409` duplicado, `400` inválido) |
| `POST /api/auth/verificar` (o `GET`) | No | `{ correo, codigo }` | `200` cuenta verificada (`400` inválido, usado, expirado o >5 intentos) |
| `POST /api/auth/reenviar-verificacion` | No | `{ correo }` | `200` nuevo código enviado, anula anteriores |
| `POST /api/auth/login` | No | `{ correo, password }` | `200` `{ token, tipo, expiraEn, usuario }` (`401` credenciales, `403` sin verificar) |
| `GET /api/auth/google` y `/google/callback` | No | `state` / `code` | Redirección a Google y retorno a `APP_REDIRECT_URL?codigo=...` |
| `GET /api/auth/facebook` y `/facebook/callback` | No | `state` / `code` | Redirección a Facebook y retorno a `APP_REDIRECT_URL?codigo=...` |
| `POST /api/auth/oauth/token` | No | `{ codigo }` | `200` `{ token, tipo, expiraEn, usuario }` (`401` código inválido/usado/expirado) |
| `GET /api/auth/oauth/resultado` | No | `?codigo=...` | `200` muestra el código OAuth recibido para pruebas sin app móvil |
| `GET /api/auth/perfil` | JWT | — | `200` `{ usuario }` sin contraseña ni secretos (`401` sin token) |

### `srv-gestion`
| Recurso | Endpoints (todos exigen JWT) | Reglas y códigos |
| :--- | :--- | :--- |
| Salud | `GET /` (público) | `200` estado activo |
| Personas | `GET /api/usuarios`, `GET /api/usuarios/:id`, `POST /api/usuarios`, `PUT /api/usuarios/:id`, `DELETE /api/usuarios/:id` | Borrado lógico (`estado = 0`), edad calculada en servidor, fecha real no futura, detalle incluye `telefonos` y `perfilesSociales` |
| Teléfonos | `GET /api/telefonos`, `GET /api/telefonos/usuario/:usuarioId`, `POST /api/telefonos`, `PUT /api/telefonos/:id`, `DELETE /api/telefonos/:id` | `numero` 7–15 dígitos (`+` opcional), `tipo` en `Celular \| Fijo \| Trabajo \| Otro` |
| Redes sociales | `GET /api/redes-sociales`, `POST /api/redes-sociales`, `PUT /api/redes-sociales/:id`, `DELETE /api/redes-sociales/:id` | Nombre único (`409` duplicado), `409` al eliminar si tiene perfiles asociados |
| Perfiles sociales | `GET /api/perfiles-sociales`, `GET /api/perfiles-sociales/usuario/:usuarioId`, `POST /api/perfiles-sociales`, `PUT/DELETE /api/perfiles-sociales/:redSocialId/:usuarioId` | `urlPerfil` inicia con `http://` o `https://`, `409` si la persona ya tiene perfil en la misma red |

### `srv-reportes`
| Método y Ruta | Auth | Entrada | Respuesta esperada |
| :--- | :---: | :--- | :--- |
| `GET /` | No | — | `200` estado activo |
| `GET /api/reportes/personas` | JWT | — | `200` PDF (`application/pdf`, `attachment; filename="reporte_personas_AAAA-MM-DD.pdf"`), `401` sin token, `502/503` si `srv-gestion` falla |

---

## 8. Instalación Local y Despliegue

### Ejecución local con Worktrees (3 ramas en paralelo)
Desde la raíz del repositorio en `main`:
```bash
git worktree add .worktrees/srv-autenticacion srv-autenticacion
git worktree add .worktrees/srv-gestion srv-gestion
git worktree add .worktrees/srv-reportes srv-reportes
```
En cada carpeta:
1. Copie `.env.example` a `.env` y complete sus credenciales.
2. Ejecute `npm install` y `npm start` (o `npm test` para pruebas unitarias).

### Despliegue en Render (recomendado)
Cree un **Web Service** independiente por cada rama (`srv-autenticacion`, `srv-gestion`, `srv-reportes`):
- **Branch:** nombre exacto de la rama del microservicio.
- **Build Command:** `npm install`
- **Start Command:** `npm start`
- **Environment Variables:** configure las variables de la sección 5 en el panel de Render.

### Despliegue en Vercel (alternativa)
Cree un proyecto por microservicio, configure **Settings → Environments → Production → Branch Tracking** apuntando a la rama del servicio, defina las variables de entorno (usando el pooler en puerto `6543`) y use el dominio de producción.

---

## 9. Colección de Postman y Evidencias

- Colección exportada: `postman/gestion_personal_backend.postman_collection.json`
- PDF de ejemplo: `docs/reporte_ejemplo.pdf`
- Carpeta de capturas: `docs/evidencias/`
