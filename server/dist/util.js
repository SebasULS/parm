"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.escapar = exports.codigoReserva = exports.aMinutos = void 0;
exports.fechaLarga = fechaLarga;
exports.hora12 = hora12;
exports.fechaHora = fechaHora;
exports.textoLocal = textoLocal;
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const pad = (n) => String(n).padStart(2, '0');
/** '2026-12-04' -> 'viernes 04 de diciembre' */
function fechaLarga(iso) {
    const [y, m, d] = iso.split('-').map(Number);
    const f = new Date(y, m - 1, d);
    return `${DIAS[f.getDay()]} ${pad(d)} de ${MESES[m - 1]}`;
}
/** '14:30' -> '2:30 pm' ; '12:00' -> '12:00 pm' */
function hora12(hhmm) {
    const [h, m] = hhmm.split(':').map(Number);
    const sufijo = h >= 12 ? 'pm' : 'am';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${pad(m)} ${sufijo}`;
}
const aMinutos = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return h * 60 + m;
};
exports.aMinutos = aMinutos;
function fechaHora(fecha, hhmm) {
    const [y, m, d] = fecha.split('-').map(Number);
    const [h, mi] = hhmm.split(':').map(Number);
    return new Date(y, m - 1, d, h, mi);
}
/** Fecha-hora local como texto para PostgreSQL: 'YYYY-MM-DD HH:MM:SS' */
function textoLocal(d) {
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
}
const codigoReserva = (id) => `RES-${String(id).padStart(5, '0')}`;
exports.codigoReserva = codigoReserva;
const escapar = (s) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
exports.escapar = escapar;
//# sourceMappingURL=util.js.map