/**
 * Apps Script de Reserva de Espacios La Salle.
 * Hace dos cosas desde TU cuenta @ulasalle.edu.pe:
 *   1) crearFormularioAsistencia(): crea el Google Form de asistencia (ejecutar UNA vez).
 *   2) doPost(): recibe los correos de la API y los envía con MailApp (publicar como app web).
 * Instrucciones completas en LEEME.md (misma carpeta).
 */

// Debe ser igual a APPS_SCRIPT_SECRETO en server/.env
const SECRETO = 'cambia-este-secreto';

// ------------------------------------------------------------------
// 1) Formulario de asistencia
// ------------------------------------------------------------------
function crearFormularioAsistencia() {
  const form = FormApp.create('Registro de asistencia · Eventos Universidad La Salle');
  form.setDescription(
    'Registra tu asistencia al evento. Solo pueden responder cuentas institucionales @ulasalle.edu.pe; ' +
    'tu correo se guarda automáticamente.'
  );

  // Guardar el correo de quien responde
  try {
    form.setEmailCollectionType(FormApp.EmailCollectionType.VERIFIED);
  } catch (e) {
    form.setCollectEmail(true);
  }
  // Solo usuarios del dominio de la universidad (cuentas de Google Workspace de La Salle)
  form.setRequireLogin(true);
  form.setConfirmationMessage('¡Listo! Tu asistencia quedó registrada.');

  const evento = form.addTextItem()
    .setTitle('Evento')
    .setHelpText('Se completa solo al escanear el QR. No lo modifiques.')
    .setRequired(true);
  form.addTextItem().setTitle('Nombre completo').setRequired(true);
  form.addTextItem().setTitle('Carrera').setRequired(true);
  form.addListItem()
    .setTitle('Semestre')
    .setChoiceValues(['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'])
    .setRequired(true);

  // Hoja de cálculo donde se guardan las respuestas
  const hoja = SpreadsheetApp.create('Asistencia · Eventos Universidad La Salle');
  form.setDestination(FormApp.DestinationType.SPREADSHEET, hoja.getId());

  // Averiguar el "entry.XXXX" del campo Evento para prellenarlo desde el QR
  const prellenada = form.createResponse()
    .withItemResponse(evento.createResponse('PRUEBA'))
    .toPrefilledUrl();
  const entrada = (prellenada.match(/(entry\.\d+)=PRUEBA/) || [])[1];

  Logger.log('Copia estas dos líneas en server/.env:');
  Logger.log('FORM_URL=' + form.getPublishedUrl());
  Logger.log('FORM_ENTRY_EVENTO=' + entrada);
  Logger.log('Editar el formulario: ' + form.getEditUrl());
  Logger.log('Respuestas (hoja de cálculo): ' + hoja.getUrl());
}

// ------------------------------------------------------------------
// 2) Envío de correos (app web)
// ------------------------------------------------------------------
function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.secreto !== SECRETO) return responder({ ok: false, error: 'no autorizado' });

    const mensaje = {
      to: d.para,
      subject: d.asunto,
      htmlBody: d.html,
      name: d.remitente || 'Reserva de Espacios - Universidad La Salle',
    };
    const adjuntos = (d.adjuntos || []).map(function (a) {
      return Utilities.newBlob(Utilities.base64Decode(a.base64), a.tipo, a.nombre);
    });
    if (adjuntos.length) {
      mensaje.attachments = adjuntos;
      mensaje.inlineImages = {};
      (d.adjuntos || []).forEach(function (a, i) {
        if (a.cid) mensaje.inlineImages[a.cid] = adjuntos[i];
      });
    }
    MailApp.sendEmail(mensaje);
    return responder({ ok: true, restantesHoy: MailApp.getRemainingDailyQuota() });
  } catch (err) {
    return responder({ ok: false, error: String(err) });
  }
}

function responder(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Para probar el envío desde el editor: ejecuta esta función y revisa tu bandeja.
function probarCorreo() {
  MailApp.sendEmail({
    to: Session.getActiveUser().getEmail(),
    subject: 'Prueba · Reserva de Espacios La Salle',
    htmlBody: '<p>Si lees esto, el envío funciona.</p>',
  });
}
