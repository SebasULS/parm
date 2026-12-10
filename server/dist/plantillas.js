"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.nuevaSolicitudAutoridad = nuevaSolicitudAutoridad;
exports.solicitudRecibida = solicitudRecibida;
exports.solicitudAprobada = solicitudAprobada;
exports.solicitudRechazada = solicitudRechazada;
exports.recordatorio = recordatorio;
exports.reservaCancelada = reservaCancelada;
const config_1 = require("./config");
const util_1 = require("./util");
const AZUL = '#1B4A6B';
const CELESTE = '#0A8FD8';
const GRIS = '#6B7785';
const cuando = (d) => `el día <b>${(0, util_1.fechaLarga)(d.fecha)}</b> de <b>${(0, util_1.hora12)(d.inicio)}</b> a <b>${(0, util_1.hora12)(d.fin)}</b>`;
const espacioTexto = (d) => `el <b>${(0, util_1.escapar)(d.espacio.replace(/^Auditorio/, 'auditorio'))}</b>`;
function p(html) {
    return `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:#1E3A52;">${html}</p>`;
}
function tablaDatos(d, conSolicitante) {
    const filas = [
        ['Código', d.codigo],
        ['Actividad', `${(0, util_1.escapar)(d.titulo)} (${(0, util_1.escapar)(d.tipo)})`],
        ['Espacio', (0, util_1.escapar)(d.espacio)],
        ['Fecha', (0, util_1.fechaLarga)(d.fecha)],
        ['Horario', `${(0, util_1.hora12)(d.inicio)} – ${(0, util_1.hora12)(d.fin)}`],
        ['Aforo estimado', `${d.aforo} personas`],
        ['Equipamiento', d.equipamiento.length ? (0, util_1.escapar)(d.equipamiento.join(', ')) : 'Ninguno'],
    ];
    if (conSolicitante) {
        filas.splice(1, 0, ['Solicitante', `${(0, util_1.escapar)(d.solicitante)} (${(0, util_1.escapar)(d.rol)})<br><span style="color:${GRIS};">${(0, util_1.escapar)(d.solicitanteEmail)}</span>`]);
    }
    return `<table role="presentation" cellpadding="0" cellspacing="0" width="100%" style="border-collapse:collapse;margin:6px 0 18px;border:1px solid #DDE6EE;border-radius:8px;">
${filas
        .map(([k, v], i) => `<tr style="background:${i % 2 ? '#FFFFFF' : '#F5F8FB'};">
  <td style="padding:9px 14px;font-size:13px;color:${GRIS};width:150px;vertical-align:top;">${k}</td>
  <td style="padding:9px 14px;font-size:14px;color:#1E3A52;">${v}</td>
</tr>`)
        .join('\n')}
</table>`;
}
function boton(texto, url) {
    return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;"><tr><td style="background:${CELESTE};border-radius:8px;">
<a href="${url}" style="display:inline-block;padding:12px 22px;font-size:14px;font-weight:bold;color:#FFFFFF;text-decoration:none;">${texto}</a>
</td></tr></table>`;
}
const AVISO = `
<p style="margin:0 0 10px;font-size:12px;font-weight:bold;color:${AZUL};">AVISO DE CONFIDENCIALIDAD DE CORREO ELECTRÓNICO</p>
<p style="margin:0 0 10px;font-size:11px;line-height:1.6;color:${GRIS};">Los datos personales vinculados a este correo electrónico respetan las exigencias de la Ley N° 29733, Ley de Protección de Datos Personales, y su Reglamento. Universidad La Salle realiza el tratamiento de los datos de carácter personal cumpliendo con la normativa mencionada. Toda la información transferida en este correo, sean fotografías, videos, audios o similares, deberá ser tratada con absoluto respeto a todos los principios y medidas de seguridad establecidas en la legislación aplicable.</p>
<p style="margin:0 0 10px;font-size:11px;line-height:1.6;color:${GRIS};">Para mayor información revisar la Política de Protección de Datos Personales ingresando al siguiente enlace: <a href="https://www.ulasalle.edu.pe/privacidad/" style="color:${CELESTE};font-weight:bold;">https://www.ulasalle.edu.pe/privacidad/</a></p>
<p style="margin:0 0 10px;font-size:11px;line-height:1.6;color:${GRIS};">Este mensaje está dirigido sólo para uso del destinatario previsto y puede contener información PRIVILEGIADA y/o CONFIDENCIAL. Si usted no es el destinatario previsto, se le informa que cualquier uso, difusión, acceso o copia de este mensaje está prohibido. Si usted ha recibido este mensaje por error, destrúyalo por favor incluyendo sus adjuntos y notifíquenos inmediatamente.</p>
<p style="margin:0;font-size:11px;line-height:1.6;color:${GRIS};">This message is intended only for the use of the intended recipient and may contain PRIVILEGED and/or CONFIDENTIAL information. If you are not the intended recipient, you are hereby notified that any use, dissemination, disclosure or copying of this message is prohibited. If you have received this message in error, please destroy it including its attachments and notify us immediately.</p>`;
function marco(contenido) {
    return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#EEF3F7;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#EEF3F7;padding:24px 12px;"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:640px;background:#FFFFFF;border-radius:12px;overflow:hidden;">
  <tr><td style="background:${AZUL};padding:20px 28px;">
    <div style="font-size:20px;font-weight:bold;color:#FFFFFF;">Universidad La Salle</div>
    <div style="font-size:13px;color:#BFE3F7;margin-top:2px;">Reserva de Espacios</div>
  </td></tr>
  <tr><td style="padding:28px 28px 8px;">
${contenido}
    ${p(`Atentamente,<br><b>Gestión de Espacios</b><br>Universidad La Salle`)}
  </td></tr>
  <tr><td style="padding:20px 28px 26px;border-top:1px solid #DDE6EE;">${AVISO}</td></tr>
</table>
</td></tr></table>
</body></html>`;
}
const urlPanel = () => `${config_1.CONFIG.frontUrl}/?pagina=admin`;
const urlMias = () => `${config_1.CONFIG.frontUrl}/?pagina=mis-reservas`;
// ---------- 1. A la autoridad: nueva solicitud ----------
function nuevaSolicitudAutoridad(d, nombreAutoridad) {
    return {
        asunto: `Nueva solicitud de reserva ${d.codigo}: ${d.titulo}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(nombreAutoridad)}:`) +
            p(`Se ha recibido una nueva solicitud de reserva de ${espacioTexto(d)} para la actividad <b>«${(0, util_1.escapar)(d.titulo)}»</b>, que se llevaría a cabo ${cuando(d)}.`) +
            tablaDatos(d, true) +
            p('Le pedimos revisar la solicitud y aprobarla o rechazarla dentro de las próximas 48 horas desde el Panel del administrador.') +
            boton('Revisar la solicitud', urlPanel())),
    };
}
// ---------- 2. Al solicitante: solicitud recibida ----------
function solicitudRecibida(d) {
    return {
        asunto: `Solicitud recibida ${d.codigo}: ${d.titulo}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(d.solicitante)}:`) +
            p(`Su solicitud de reserva de ${espacioTexto(d)} para la actividad <b>«${(0, util_1.escapar)(d.titulo)}»</b>, ${cuando(d)}, fue enviada y recibida correctamente.`) +
            p('Le enviaremos una respuesta en un plazo máximo de <b>48 horas</b>.') +
            tablaDatos(d, false) +
            boton('Ver mis reservas', urlMias())),
    };
}
// ---------- 3. Al solicitante: solicitud aprobada (con QR) ----------
function solicitudAprobada(d, cidQr) {
    return {
        asunto: `Reserva aprobada ${d.codigo}: ${d.titulo}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(d.solicitante)}:`) +
            p(`Le informamos que su solicitud de reserva de ${espacioTexto(d)} para la actividad <b>«${(0, util_1.escapar)(d.titulo)}»</b> fue <b style="color:#2E7D32;">aprobada</b>. El evento se llevará a cabo ${cuando(d)}.`) +
            tablaDatos(d, false) +
            p('Adjuntamos el <b>código QR de asistencia</b>. Los participantes deberán escanearlo y completar el registro con su correo institucional @ulasalle.edu.pe.') +
            `<div style="text-align:center;margin:6px 0 20px;"><img src="cid:${cidQr}" alt="Código QR de asistencia" width="220" height="220" style="border:1px solid #DDE6EE;border-radius:8px;"></div>` +
            p('Recuerde que puede cancelar la reserva hasta 24 horas antes del inicio desde la sección «Mis reservas», para que el espacio quede libre.')),
    };
}
// ---------- 4. Al solicitante: solicitud rechazada ----------
function solicitudRechazada(d) {
    return {
        asunto: `Solicitud no aprobada ${d.codigo}: ${d.titulo}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(d.solicitante)}:`) +
            p(`Lamentamos informarle que su solicitud de reserva de ${espacioTexto(d)} para la actividad <b>«${(0, util_1.escapar)(d.titulo)}»</b>, ${cuando(d)}, no pudo ser aprobada.`) +
            (d.motivo ? p(`<b>Motivo:</b> ${(0, util_1.escapar)(d.motivo)}`) : '') +
            p('Puede revisar la disponibilidad y enviar una nueva solicitud en otro horario o espacio.') +
            boton('Ver disponibilidad', `${config_1.CONFIG.frontUrl}/?pagina=disponibilidad`)),
    };
}
// ---------- 5. Recordatorio 24 h antes ----------
function recordatorio(d) {
    return {
        asunto: `Recordatorio: ${d.titulo} – ${(0, util_1.fechaLarga)(d.fecha)}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(d.solicitante)}:`) +
            p(`Le recordamos que su evento <b>«${(0, util_1.escapar)(d.titulo)}»</b> se llevará a cabo ${cuando(d)}, en ${espacioTexto(d)}.`) +
            tablaDatos(d, false) +
            p('Si ya no realizará el evento, por favor cancélelo desde «Mis reservas» para liberar el espacio.')),
    };
}
// ---------- 6. A la autoridad: reserva cancelada ----------
function reservaCancelada(d, nombreAutoridad) {
    return {
        asunto: `Reserva cancelada ${d.codigo}: ${d.titulo}`,
        html: marco(p(`Estimado(a) ${(0, util_1.escapar)(nombreAutoridad)}:`) +
            p(`La reserva de ${espacioTexto(d)} para la actividad <b>«${(0, util_1.escapar)(d.titulo)}»</b>, ${cuando(d)}, fue cancelada. El horario quedó libre.`) +
            tablaDatos(d, true)),
    };
}
//# sourceMappingURL=plantillas.js.map