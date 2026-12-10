# Google: formulario de asistencia y envío de correos

Todo se hace **con tu cuenta `pdelgadoc@ulasalle.edu.pe`**, así el formulario solo acepta cuentas de La Salle
y los correos salen desde tu cuenta institucional.

## 1. Crear el proyecto de Apps Script

1. Entra a <https://script.google.com> con tu cuenta de La Salle → **Nuevo proyecto**.
2. Ponle de nombre `Reserva de Espacios La Salle`.
3. Borra el contenido de `Código.gs` y pega todo el archivo [`Codigo.gs`](Codigo.gs).
4. Cambia la constante `SECRETO` por una frase propia (la misma irá en `APPS_SCRIPT_SECRETO`).
5. Guarda (Ctrl+S).

## 2. Crear el formulario de asistencia (una sola vez)

1. Arriba, elige la función **`crearFormularioAsistencia`** y pulsa **Ejecutar**.
2. Google pedirá permisos (Formularios, Hojas de cálculo, Gmail): acéptalos.
3. Abre **Registro de ejecución**. Verás algo así:
   ```
   FORM_URL=https://docs.google.com/forms/d/e/XXXX/viewform
   FORM_ENTRY_EVENTO=entry.123456789
   ```
4. Copia esas dos líneas en `server/.env`.

El formulario pide **Nombre completo, Carrera y Semestre**, guarda el **correo** de quien responde y solo deja
responder a cuentas **@ulasalle.edu.pe**. El campo *Evento* se llena solo con el código de la reserva al escanear el QR.
Las respuestas quedan en la hoja de cálculo *Asistencia · Eventos Universidad La Salle* de tu Drive.

## 3. Publicar el envío de correos

1. **Implementar → Nueva implementación → tipo: Aplicación web**.
2. *Ejecutar como*: **Yo**. *Quién tiene acceso*: **Cualquier usuario** (o *Cualquiera*).
3. Pulsa **Implementar** y copia la URL que termina en `/exec`.
4. En `server/.env`:
   ```
   MAIL_DRIVER=apps-script
   APPS_SCRIPT_URL=https://script.google.com/macros/s/XXXX/exec
   APPS_SCRIPT_SECRETO=la-misma-frase-de-SECRETO
   ```
5. Reinicia la API.

> **Posible inconveniente:** si el administrador de Google de La Salle no permite publicar apps web para
> "Cualquier usuario", solo aparecerá la opción "Cualquier usuario de Universidad La Salle" y la API no podrá
> llamarla. En ese caso usa `MAIL_DRIVER=smtp` con una **contraseña de aplicación** de Google
> (<https://myaccount.google.com/apppasswords>, requiere verificación en 2 pasos), o deja `MAIL_DRIVER=consola`
> mientras tanto.

Límite de MailApp para cuentas de Google Workspace: alrededor de 1500 destinatarios al día.
