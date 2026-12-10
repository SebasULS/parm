# Puesta en marcha: front + API + base de datos

```
Parmenia/
├─ src/            ← front (React + Vite) en http://localhost:5180
└─ server/         ← API (NestJS) en http://localhost:3000/api + PostgreSQL
```

## 1. Instalar dependencias con pnpm (una vez)

El proyecto usa **pnpm** (más seguro que npm: no ejecuta scripts de instalación de terceros salvo los permitidos,
no instala versiones publicadas hace menos de 24 h y cada paquete solo ve sus propias dependencias).
Front y API se instalan juntos porque son un *workspace* (`pnpm-workspace.yaml`).

```powershell
# Solo la primera vez: instalar pnpm
npm install -g pnpm@latest        # o: corepack enable pnpm

# Si antes instalaste con npm, borra lo de npm
Remove-Item -Recurse -Force node_modules, package-lock.json

pnpm install                      # front + API
```

Para revisar vulnerabilidades conocidas: `pnpm audit`.

## 2. Configurar la base de datos

1. Copia `server/.env.example` con el nombre `server/.env` (en PowerShell: `copy server\.env.example server\.env`),
   ábrelo y pon la contraseña de tu PostgreSQL en `DB_PASSWORD`
   (la que elegiste al instalarlo; el usuario por defecto es `postgres`).
2. Crea la base de datos, las tablas y las cuentas:

```bash
pnpm db:setup          # base limpia
# o
pnpm db:demo           # además agrega 6 reservas de ejemplo
```

Se puede volver a ejecutar sin perder datos.

## 3. Arrancar (dos terminales)

```bash
pnpm dev:api           # terminal 1: API en el puerto 3000
pnpm dev               # terminal 2: front en http://localhost:5180
```

## 4. Cuentas para probar

| Cuenta | Contraseña | Permiso |
|---|---|---|
| `pdelgadoc@ulasalle.edu.pe` | `Autoridad2026*` (o el botón de Google) | **Autoridad**: aprueba, rechaza, da permisos, ve reportes |
| `solicitante.prueba@ulasalle.edu.pe` | `Prueba2026*` | **Solicitante** (nivel bajo, cuenta ficticia) |

Cualquier otra persona con cuenta **@ulasalle.edu.pe** puede entrar con Google y queda como *Solicitante*.
Desde **Usuarios y permisos** la autoridad puede convertirla en autoridad.
Las contraseñas se cambian en `server/.env` (`ADMIN_PASSWORD`, `PRUEBA_PASSWORD`) y luego `pnpm db:setup`
(la de autoridad solo se fija la primera vez).

## 5. Qué pasa con los correos

| Momento | A quién | Contenido |
|---|---|---|
| Se envía una solicitud | Autoridades | Datos de la solicitud y botón al panel |
| Se envía una solicitud | Solicitante | “Su solicitud fue enviada y recibida… respuesta en 48 horas” |
| La autoridad aprueba | Solicitante | Confirmación + **QR de asistencia** (adjunto e incrustado) |
| La autoridad rechaza | Solicitante | Aviso con el motivo |
| 24 h antes del evento | Solicitante | Recordatorio |
| Se cancela una reserva aprobada | Autoridades | Aviso de horario liberado |

Todos llevan al final el **Aviso de confidencialidad** de La Salle.

Por defecto `MAIL_DRIVER=consola`: los correos **no se envían**, se guardan como `.html` en
`server/correos-generados/` para abrirlos en el navegador. Para enviarlos de verdad, sigue
[`server/google/LEEME.md`](server/google/LEEME.md) (Apps Script) o usa SMTP.

## 6. Login con Google (cuentas @ulasalle.edu.pe)

1. Entra a <https://console.cloud.google.com> → crea un proyecto “Reserva de Espacios La Salle”.
2. **APIs y servicios → Pantalla de consentimiento de OAuth**: tipo **Interno** (si te deja; solo cuentas de La Salle)
   o **Externo** y luego *Publicar la aplicación*. Pide solo `email`, `profile`, `openid`.
3. **Credenciales → Crear credenciales → ID de cliente de OAuth → Aplicación web**.
   *Orígenes de JavaScript autorizados*: `http://localhost:5180` y `http://localhost`.
4. Copia el **ID de cliente** en `server/.env` → `GOOGLE_CLIENT_ID=...apps.googleusercontent.com` y reinicia la API.

La API rechaza cualquier cuenta que no sea `@ulasalle.edu.pe` (revisa el dominio `hd` firmado por Google),
aunque alguien modifique el front.

## 7. Formulario de asistencia (QR)

Ver [`server/google/LEEME.md`](server/google/LEEME.md): un Apps Script crea el Google Form
(Nombre completo, Carrera, Semestre; guarda el correo; solo cuentas @ulasalle.edu.pe) y te da
`FORM_URL` y `FORM_ENTRY_EVENTO`. El QR de cada reserva abre ese formulario con el código del evento ya escrito,
así todas las asistencias quedan en una sola hoja de cálculo, separadas por evento.

## 8. Reglas que aplica la API

- Solo correos `@ulasalle.edu.pe` (también lo exige la base de datos).
- 24 h de anticipación, horario 07:00–22:00, de 30 min a 8 h, aforo ≤ capacidad.
- **Cero cruces**: además de la validación, PostgreSQL tiene una restricción `EXCLUDE USING gist`
  que impide guardar dos reservas aprobadas que se crucen, aunque dos autoridades aprueben al mismo tiempo.
- El solicitante puede cancelar hasta 24 h antes; la autoridad, siempre.
- Cambios en tiempo real: al crear, aprobar, rechazar o cancelar, todas las pantallas abiertas se actualizan (Socket.IO).

## 9. Tiempo real (WebSocket)

- Cada pestaña se conecta con su sesión; la barra superior muestra **“En vivo · N personas”**.
- Varias personas pueden llenar y enviar solicitudes **a la vez**: cada una se guarda por separado.
  Mientras alguien llena el formulario, los demás ven en la línea de tiempo una franja ámbar
  (“alguien lo está solicitando ahora”) y, si su horario se cruza, un aviso en el formulario.
- Notificaciones al instante: la autoridad ve “Nueva solicitud…” y el solicitante ve “Tu solicitud fue aprobada/rechazada”.
- Si se corta la conexión, se reconecta sola y recarga los datos.

## 10. Reportes por solicitud

Módulo lateral **Reportes por solicitud** (solo autoridad; el solicitante solo ve horarios, solicita y sigue *Mis reservas*): lista todas las solicitudes
con filtros de **periodo** (hoy, 7 días, 30 días, este mes, 3 meses, todo o fechas propias), **según** fecha de la solicitud
o del evento, **estado** (aceptadas, rechazadas, pendientes, canceladas), espacio y búsqueda. Se exporta a **Excel (.xlsx)** con los colores de La Salle.
Cada solicitud abre su **reporte individual**: datos del evento, solicitante, quién la revisó, tiempo de respuesta,
motivo e **historial** (enviada, correos, aprobada/rechazada, cancelada, recordatorio). Se imprime o se guarda como PDF.

El historial se guarda en la tabla `reserva_eventos`. Si ya habías creado la base de datos, vuelve a ejecutar
`pnpm db:setup` para crearla (completa el historial de las solicitudes que ya existían).

### Apartado "Otros" (solo autoridad)

- **Registro de asistencia**: abre la hoja de cálculo del formulario (`ASISTENCIA_URL` en `server/.env`).
- **Equipamiento**: lo que se puede pedir en cada espacio; se agrega o quita y se actualiza al instante en el formulario.
  Se guarda en la tabla `equipos` (si tu base es anterior, ejecuta `pnpm db:setup`).
- **QR de la página**: QR de `FRONT_URL` (p. ej. el enlace público de *Ports* de VS Code) para entrar escaneándolo;
  tiene vista de pantalla completa para proyectar.

## 11. Desplegar en internet (Supabase + Render)

Supabase guarda **la base de datos**. La API (NestJS, con WebSocket y tareas programadas) necesita un servidor
Node siempre encendido, que Supabase no ofrece: se usa **Render**. En producción la API también entrega el front,
así que es **un solo servicio y una sola dirección**.

### a) Base de datos en Supabase
1. <https://supabase.com> → *New project* (región: São Paulo). Guarda la contraseña de la base.
2. Botón **Connect** → **Session pooler** (funciona con IPv4). Anota host, puerto, usuario y base:
   `aws-0-<region>.pooler.supabase.com`, `5432`, `postgres.<ref-del-proyecto>`, `postgres`.
3. Crea las tablas desde tu PC (Git Bash). Las variables escritas así tienen prioridad sobre `server/.env`:

```bash
DB_HOST=aws-0-<region>.pooler.supabase.com DB_PORT=5432 DB_USER=postgres.<ref> DB_PASSWORD='<contraseña-de-supabase>' DB_NAME=postgres DB_SSL=true pnpm db:setup
```

### b) Servicio en Render
1. Sube el proyecto a GitHub (sin `server/.env`: ya está en `.gitignore`).
2. <https://render.com> → **New → Web Service** → elige el repositorio.
   - **Build command**: `npm install -g pnpm@latest && pnpm install --frozen-lockfile && pnpm build:prod`
   - **Start command**: `pnpm start`
3. **Environment**: copia las variables de `server/.env` con estos cambios:

| Variable | Valor en producción |
|---|---|
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD` | Los del Session pooler de Supabase |
| `DB_NAME` | `postgres` |
| `DB_SSL` | `true` |
| `FRONT_URL` | La dirección que te da Render, p. ej. `https://reservas-lasalle.onrender.com` |
| `JWT_SECRET` | Una clave nueva (no la de tu PC) |
| `NODE_VERSION` | `24` |

   No pongas `PORT` (Render lo asigna) ni `NODE_ENV=production` en el build (se necesitan Vite y Nest para compilar).
4. En Google Cloud → tu ID de cliente OAuth → *Orígenes de JavaScript autorizados*: agrega la dirección de Render.

**Plan gratuito de Render**: el servicio se duerme tras 15 min sin visitas (la primera carga tarda ~1 min) y, mientras
duerme, no corren los recordatorios de 24 h. Para uso real, usa un plan pagado (Render Starter o Railway).

### Probar la versión de producción en tu PC
```bash
pnpm build:prod
pnpm start            # todo en http://localhost:3000
```

## Posibles inconvenientes

- **Google Cloud bloqueado**: si La Salle no deja a los alumnos crear proyectos o el tipo *Interno*,
  crea el proyecto con un Gmail personal (tipo *Externo*, publicado). La restricción al dominio la hace la API.
- **Apps Script “Cualquier usuario”**: si el dominio no permite publicar la app web para cualquiera,
  usa `MAIL_DRIVER=smtp` con una contraseña de aplicación, o deja `consola`.
- **Cuenta de prueba ficticia**: `solicitante.prueba@ulasalle.edu.pe` no existe, así que sus correos rebotarán
  (en modo `consola` igual se generan los archivos).
- Si `pnpm db:setup` falla con *permission denied for … btree_gist*, ejecútalo con el usuario `postgres`.
