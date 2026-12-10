"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __importStar = (this && this.__importStar) || function (mod) {
    if (mod && mod.__esModule) return mod;
    var result = {};
    if (mod != null) for (var k in mod) if (k !== "default" && Object.prototype.hasOwnProperty.call(mod, k)) __createBinding(result, mod, k);
    __setModuleDefault(result, mod);
    return result;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ReservasController = exports.ReservasService = exports.REGLAS = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const auth_1 = require("./auth");
const config_1 = require("./config");
const correo_service_1 = require("./correo.service");
const db_service_1 = require("./db.service");
const P = __importStar(require("./plantillas"));
const tiempo_real_gateway_1 = require("./tiempo-real.gateway");
const util_1 = require("./util");
// ---------- Reglas de negocio ----------
exports.REGLAS = {
    aperturaMin: 7 * 60,
    cierreMin: 22 * 60,
    anticipacionHoras: 24,
    cancelacionHoras: 24,
    duracionMinMin: 30,
    duracionMaxHoras: 8,
};
const SELECT = `
  SELECT r.id, r.espacio_id, e.nombre AS espacio_nombre, e.corto AS espacio_corto, e.capacidad,
         r.usuario_id, u.nombre AS solicitante, u.email AS solicitante_email,
         r.titulo, r.tipo, r.rol_solicitante, r.fecha,
         to_char(r.inicio, 'HH24:MI') AS inicio, to_char(r.fin, 'HH24:MI') AS fin,
         r.aforo, r.equipamiento, r.descripcion, r.estado, r.motivo, r.creado_en, r.revisado_en
    FROM reservas r
    JOIN usuarios u ON u.id = r.usuario_id
    JOIN espacios e ON e.id = r.espacio_id`;
const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const RE_HORA = /^\d{2}:\d{2}$/;
let ReservasService = class ReservasService {
    constructor(db, correo, tiempoReal) {
        this.db = db;
        this.correo = correo;
        this.tiempoReal = tiempoReal;
        this.log = new common_1.Logger('Reservas');
    }
    /** Forma que usa el front */
    aJson(r) {
        return {
            id: String(r.id),
            codigo: (0, util_1.codigoReserva)(r.id),
            espacioId: r.espacio_id,
            titulo: r.titulo,
            tipo: r.tipo,
            rol: r.rol_solicitante,
            solicitante: r.solicitante,
            solicitanteEmail: r.solicitante_email,
            usuarioId: r.usuario_id,
            fecha: r.fecha,
            inicio: r.inicio,
            fin: r.fin,
            aforo: r.aforo,
            equipamiento: r.equipamiento,
            descripcion: r.descripcion,
            estado: r.estado,
            motivo: r.motivo,
            creadoEn: r.creado_en,
            revisadoEn: r.revisado_en,
        };
    }
    datosCorreo(r) {
        return {
            codigo: (0, util_1.codigoReserva)(r.id),
            titulo: r.titulo,
            tipo: r.tipo,
            espacio: r.espacio_nombre,
            fecha: r.fecha,
            inicio: r.inicio,
            fin: r.fin,
            aforo: r.aforo,
            equipamiento: r.equipamiento,
            solicitante: r.solicitante,
            solicitanteEmail: r.solicitante_email,
            rol: r.rol_solicitante,
            motivo: r.motivo,
        };
    }
    async fila(id) {
        const r = await this.db.uno(`${SELECT} WHERE r.id = $1`, [id]);
        if (!r)
            throw new common_1.NotFoundException('Reserva no encontrada.');
        return r;
    }
    autoridades() {
        return this.db.query(`SELECT email, nombre FROM usuarios WHERE rol = 'autoridad'`);
    }
    /** Guarda un paso en el historial de la solicitud (reporte individual). */
    async evento(reservaId, tipo, usuarioId, detalle) {
        try {
            await this.db.query('INSERT INTO reserva_eventos (reserva_id, tipo, usuario_id, detalle) VALUES ($1, $2, $3, $4)', [
                reservaId,
                tipo,
                usuarioId,
                detalle ?? null,
            ]);
        }
        catch (e) {
            this.log.warn(`No se pudo guardar el historial de ${(0, util_1.codigoReserva)(reservaId)}: ${e.message}`);
        }
    }
    /** Envía el correo en segundo plano y lo anota en el historial. */
    correoConHistorial(reservaId, c, tipo = 'correo') {
        return this.correo.enviar(c).then((ok) => this.evento(reservaId, tipo, null, `${c.asunto} → ${c.para.join(', ')}${ok ? '' : ' (no se pudo enviar)'}`));
    }
    async listar(desde, hasta) {
        if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta))
            throw new common_1.BadRequestException('Rango de fechas no válido.');
        const filas = await this.db.query(`${SELECT} WHERE r.fecha BETWEEN $1 AND $2 ORDER BY r.fecha, r.inicio`, [desde, hasta]);
        return filas.map((r) => this.aJson(r));
    }
    async mias(u) {
        const filas = await this.db.query(`${SELECT} WHERE r.usuario_id = $1 ORDER BY r.fecha DESC, r.inicio DESC`, [u.id]);
        return filas.map((r) => this.aJson(r));
    }
    async crear(u, b) {
        // --- Validación ---
        const titulo = (b.titulo || '').trim();
        const tipo = (b.tipo || '').trim();
        const errores = [];
        const espacio = await this.db.uno('SELECT id, capacidad FROM espacios WHERE id = $1', [b.espacioId]);
        if (!espacio)
            throw new common_1.BadRequestException('El espacio no existe.');
        if (!titulo || titulo.length > 120)
            errores.push('Escribe un nombre para el evento (máximo 120 caracteres).');
        if (!tipo || tipo.length > 40)
            errores.push('Indica el tipo de actividad.');
        if (!config_1.TIPOS_USUARIO.includes(b.rol))
            errores.push('Indica si solicitas como Alumno, Docente o Administrativo.');
        if (!RE_FECHA.test(b.fecha || '') || !RE_HORA.test(b.inicio || '') || !RE_HORA.test(b.fin || '')) {
            throw new common_1.BadRequestException('Completa la fecha y el horario.');
        }
        const ini = (0, util_1.aMinutos)(b.inicio);
        const fin = (0, util_1.aMinutos)(b.fin);
        if (fin <= ini)
            errores.push('La hora de fin debe ser posterior a la de inicio.');
        if (ini < exports.REGLAS.aperturaMin || fin > exports.REGLAS.cierreMin)
            errores.push('El horario debe estar entre 07:00 y 22:00.');
        if (fin > ini && fin - ini < exports.REGLAS.duracionMinMin)
            errores.push('La reserva mínima es de 30 minutos.');
        if (fin - ini > exports.REGLAS.duracionMaxHoras * 60)
            errores.push('La reserva máxima es de 8 horas por solicitud.');
        const horasFaltan = ((0, util_1.fechaHora)(b.fecha, b.inicio).getTime() - Date.now()) / 36e5;
        if (horasFaltan < exports.REGLAS.anticipacionHoras)
            errores.push('Se requiere al menos 24 horas de anticipación.');
        const aforo = Number(b.aforo);
        if (!Number.isInteger(aforo) || aforo < 1)
            errores.push('Indica el aforo estimado.');
        else if (aforo > espacio.capacidad)
            errores.push(`El aforo supera la capacidad del espacio (${espacio.capacidad}).`);
        if (errores.length)
            throw new common_1.BadRequestException(errores);
        const cruce = await this.db.uno(`SELECT titulo, to_char(inicio,'HH24:MI') AS inicio, to_char(fin,'HH24:MI') AS fin FROM reservas
        WHERE espacio_id = $1 AND fecha = $2 AND estado = 'aprobada' AND inicio < $4::time AND $3::time < fin LIMIT 1`, [b.espacioId, b.fecha, b.inicio, b.fin]);
        if (cruce)
            throw new common_1.ConflictException(`El horario se cruza con «${cruce.titulo}» (${cruce.inicio}–${cruce.fin}), que ya está aprobada.`);
        const catalogo = new Set((await this.db.query('SELECT nombre FROM equipos WHERE espacio_id = $1', [b.espacioId])).map((x) => x.nombre));
        const equipamiento = Array.isArray(b.equipamiento) ? [...new Set(b.equipamiento.map(String))].filter((n) => catalogo.has(n)) : [];
        const nueva = await this.db.uno(`INSERT INTO reservas (espacio_id, usuario_id, titulo, tipo, rol_solicitante, fecha, inicio, fin, aforo, equipamiento, descripcion)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`, [b.espacioId, u.id, titulo, tipo, b.rol, b.fecha, b.inicio, b.fin, aforo, equipamiento, b.descripcion?.trim() || null]);
        const r = await this.fila(nueva.id);
        await this.evento(r.id, 'creada', u.id);
        this.tiempoReal.avisarCambio();
        this.tiempoReal.notificarAutoridades({
            tipo: 'nueva',
            reservaId: String(r.id),
            mensaje: `Nueva solicitud ${(0, util_1.codigoReserva)(r.id)} de ${r.solicitante}: «${r.titulo}» (${r.espacio_corto}).`,
        });
        // --- Correos: a las autoridades y al solicitante ---
        const d = this.datosCorreo(r);
        const autoridades = await this.autoridades();
        for (const a of autoridades) {
            const m = P.nuevaSolicitudAutoridad(d, a.nombre);
            void this.correoConHistorial(r.id, { para: [a.email], asunto: m.asunto, html: m.html });
        }
        const m = P.solicitudRecibida(d);
        void this.correoConHistorial(r.id, { para: [r.solicitante_email], asunto: m.asunto, html: m.html });
        return this.aJson(r);
    }
    async aprobar(id, autoridad) {
        const actual = await this.fila(id);
        if (actual.estado !== 'pendiente')
            throw new common_1.BadRequestException(`La solicitud ya está ${actual.estado}.`);
        try {
            await this.db.query(`UPDATE reservas SET estado = 'aprobada', motivo = NULL, revisado_por = $2, revisado_en = now() WHERE id = $1 AND estado = 'pendiente'`, [id, autoridad.id]);
        }
        catch (e) {
            if (e.code === '23P01') {
                throw new common_1.ConflictException('No se puede aprobar: ya hay una reserva aprobada en ese horario y espacio.');
            }
            throw e;
        }
        const r = await this.fila(id);
        await this.evento(id, 'aprobada', autoridad.id);
        this.tiempoReal.avisarCambio();
        this.tiempoReal.notificarUsuario(r.usuario_id, {
            tipo: 'aprobada',
            reservaId: String(id),
            mensaje: `¡Tu solicitud «${r.titulo}» fue aprobada! Revisa tu correo: ahí está el QR de asistencia.`,
        });
        const d = this.datosCorreo(r);
        const qr = await this.correo.qrAsistencia(d.codigo, d.titulo);
        const m = P.solicitudAprobada(d, 'qr-asistencia');
        void this.correoConHistorial(id, {
            para: [r.solicitante_email],
            asunto: m.asunto,
            html: m.html,
            adjuntos: [{ nombre: `QR-asistencia-${d.codigo}.png`, tipo: 'image/png', contenido: qr.png, cid: 'qr-asistencia' }],
        });
        return this.aJson(r);
    }
    async rechazar(id, autoridad, motivo) {
        const actual = await this.fila(id);
        if (actual.estado !== 'pendiente')
            throw new common_1.BadRequestException(`La solicitud ya está ${actual.estado}.`);
        await this.db.query(`UPDATE reservas SET estado = 'rechazada', motivo = $3, revisado_por = $2, revisado_en = now() WHERE id = $1`, [id, autoridad.id, motivo?.trim().slice(0, 500) || null]);
        const r = await this.fila(id);
        await this.evento(id, 'rechazada', autoridad.id, r.motivo);
        this.tiempoReal.avisarCambio();
        this.tiempoReal.notificarUsuario(r.usuario_id, {
            tipo: 'rechazada',
            reservaId: String(id),
            mensaje: `Tu solicitud «${r.titulo}» no fue aprobada.${r.motivo ? ` Motivo: ${r.motivo}` : ''}`,
        });
        const m = P.solicitudRechazada(this.datosCorreo(r));
        void this.correoConHistorial(id, { para: [r.solicitante_email], asunto: m.asunto, html: m.html });
        return this.aJson(r);
    }
    async cancelar(id, u) {
        const actual = await this.fila(id);
        const esDueno = actual.usuario_id === u.id;
        if (!esDueno && u.rol !== 'autoridad')
            throw new common_1.ForbiddenException('Solo puedes cancelar tus propias reservas.');
        if (actual.estado !== 'pendiente' && actual.estado !== 'aprobada')
            throw new common_1.BadRequestException(`La reserva ya está ${actual.estado}.`);
        if (u.rol !== 'autoridad') {
            const horas = ((0, util_1.fechaHora)(actual.fecha, actual.inicio).getTime() - Date.now()) / 36e5;
            if (horas < exports.REGLAS.cancelacionHoras) {
                throw new common_1.BadRequestException('Solo se puede cancelar hasta 24 horas antes del inicio. Comunícate con la autoridad.');
            }
        }
        await this.db.query(`UPDATE reservas SET estado = 'cancelada' WHERE id = $1`, [id]);
        const r = await this.fila(id);
        await this.evento(id, 'cancelada', u.id, esDueno ? 'Cancelada por el solicitante' : `Cancelada por la autoridad ${u.nombre}`);
        this.tiempoReal.avisarCambio();
        if (!esDueno) {
            this.tiempoReal.notificarUsuario(r.usuario_id, {
                tipo: 'cancelada',
                reservaId: String(id),
                mensaje: `Tu reserva «${r.titulo}» fue cancelada por una autoridad.`,
            });
        }
        if (actual.estado === 'aprobada') {
            this.tiempoReal.notificarAutoridades({
                tipo: 'cancelada',
                reservaId: String(id),
                mensaje: `Se canceló «${r.titulo}» (${r.espacio_corto}). El horario quedó libre.`,
            });
            const d = this.datosCorreo(r);
            for (const a of await this.autoridades()) {
                const m = P.reservaCancelada(d, a.nombre);
                void this.correoConHistorial(id, { para: [a.email], asunto: m.asunto, html: m.html });
            }
        }
        return this.aJson(r);
    }
    async reportes(desde, hasta) {
        if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta) || desde > hasta)
            throw new common_1.BadRequestException('Rango de fechas no válido.');
        const p = [desde, hasta];
        const [estados, espacios, tipos, solicitantes, dias] = await Promise.all([
            this.db.query(`SELECT estado, count(*)::int AS n FROM reservas WHERE fecha BETWEEN $1 AND $2 GROUP BY estado`, p),
            this.db.query(`SELECT e.id, e.corto, e.capacidad,
                count(r.id)::int AS reservas,
                COALESCE(round(sum(EXTRACT(EPOCH FROM (r.fin - r.inicio)) / 3600)::numeric, 1), 0)::float AS horas,
                COALESCE(sum(r.aforo), 0)::int AS asistentes
           FROM espacios e
           LEFT JOIN reservas r ON r.espacio_id = e.id AND r.estado = 'aprobada' AND r.fecha BETWEEN $1 AND $2
          GROUP BY e.id ORDER BY e.capacidad`, p),
            this.db.query(`SELECT tipo, count(*)::int AS cantidad FROM reservas
          WHERE fecha BETWEEN $1 AND $2 AND estado IN ('aprobada','pendiente') GROUP BY tipo ORDER BY cantidad DESC`, p),
            this.db.query(`SELECT u.nombre, u.email, count(*)::int AS cantidad FROM reservas r JOIN usuarios u ON u.id = r.usuario_id
          WHERE r.fecha BETWEEN $1 AND $2 GROUP BY u.id ORDER BY cantidad DESC LIMIT 5`, p),
            this.db.uno(`SELECT ($2::date - $1::date + 1)::int AS n`, p),
        ]);
        const horasDisponibles = (dias?.n || 1) * ((exports.REGLAS.cierreMin - exports.REGLAS.aperturaMin) / 60);
        const totales = { total: 0, pendiente: 0, aprobada: 0, rechazada: 0, cancelada: 0 };
        for (const e of estados) {
            totales[e.estado] = e.n;
            totales.total += e.n;
        }
        return {
            desde,
            hasta,
            dias: dias?.n || 1,
            totales,
            espacios: espacios.map((e) => ({ ...e, ocupacion: Math.round((e.horas / horasDisponibles) * 1000) / 10 })),
            tipos,
            solicitantes,
        };
    }
    // ---------- Reportes por solicitud ----------
    async solicitudes(u, f) {
        const desde = f.desde || '2000-01-01';
        const hasta = f.hasta || '2100-12-31';
        if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta))
            throw new common_1.BadRequestException('Rango de fechas no válido.');
        const estados = ['pendiente', 'aprobada', 'rechazada', 'cancelada'];
        const estado = f.estado && estados.includes(f.estado) ? f.estado : '';
        // "solicitud" = cuándo se envió; "evento" = cuándo se realiza
        const columnaFecha = f.segun === 'evento' ? 'r.fecha' : "(r.creado_en AT TIME ZONE 'America/Lima')::date";
        const filas = await this.db.query(`SELECT r.id, r.espacio_id, e.nombre AS espacio_nombre, e.corto AS espacio_corto, e.capacidad,
              r.usuario_id, u.nombre AS solicitante, u.email AS solicitante_email,
              r.titulo, r.tipo, r.rol_solicitante, r.fecha,
              to_char(r.inicio, 'HH24:MI') AS inicio, to_char(r.fin, 'HH24:MI') AS fin,
              r.aforo, r.equipamiento, r.descripcion, r.estado, r.motivo, r.creado_en, r.revisado_en,
              rv.nombre AS revisor,
              round((EXTRACT(EPOCH FROM (r.revisado_en - r.creado_en)) / 3600)::numeric, 1)::float AS horas_respuesta
         FROM reservas r
         JOIN usuarios u ON u.id = r.usuario_id
         JOIN espacios e ON e.id = r.espacio_id
         LEFT JOIN usuarios rv ON rv.id = r.revisado_por
        WHERE ${columnaFecha} BETWEEN $1 AND $2
          AND ($3 = '' OR r.estado = $3)
          AND ($4 = '' OR r.espacio_id = $4)
          AND ($5 = '' OR r.titulo ILIKE '%' || $5 || '%' OR u.nombre ILIKE '%' || $5 || '%'
               OR u.email ILIKE '%' || $5 || '%' OR ('RES-' || lpad(r.id::text, 5, '0')) ILIKE '%' || $5 || '%')
          AND ($6::int IS NULL OR r.usuario_id = $6)
        ORDER BY r.creado_en DESC
        LIMIT 1000`, [desde, hasta, estado, f.espacio || '', (f.q || '').trim(), u.rol === 'autoridad' ? null : u.id]);
        return filas.map((r) => ({ ...this.aJson(r), revisor: r.revisor, horasRespuesta: r.horas_respuesta }));
    }
    async solicitud(u, id) {
        const r = await this.fila(id);
        if (u.rol !== 'autoridad' && r.usuario_id !== u.id)
            throw new common_1.ForbiddenException('Solo puedes ver tus propias solicitudes.');
        const extra = await this.db.uno(`SELECT rv.nombre AS revisor, rv.email AS revisor_email,
              round((EXTRACT(EPOCH FROM (r.revisado_en - r.creado_en)) / 3600)::numeric, 1)::float AS horas_respuesta
         FROM reservas r LEFT JOIN usuarios rv ON rv.id = r.revisado_por WHERE r.id = $1`, [id]);
        const eventos = await this.db.query(`SELECT ev.id, ev.tipo, ev.detalle, ev.creado_en AS "creadoEn", us.nombre AS usuario
         FROM reserva_eventos ev LEFT JOIN usuarios us ON us.id = ev.usuario_id
        WHERE ev.reserva_id = $1 ORDER BY ev.creado_en, ev.id`, [id]);
        return {
            ...this.aJson(r),
            espacioNombre: r.espacio_nombre,
            capacidad: r.capacidad,
            revisor: extra?.revisor ?? null,
            revisorEmail: extra?.revisor_email ?? null,
            horasRespuesta: extra?.horas_respuesta ?? null,
            eventos,
        };
    }
    /** Cada 30 minutos: recordatorio a quien tiene un evento aprobado en las próximas 24 h. */
    async enviarRecordatorios() {
        const ahora = new Date();
        const manana = new Date(ahora.getTime() + 24 * 36e5);
        const filas = await this.db.query(`${SELECT} WHERE r.estado = 'aprobada' AND NOT r.recordatorio_enviado
         AND (r.fecha + r.inicio) BETWEEN $1::timestamp AND $2::timestamp`, [(0, util_1.textoLocal)(ahora), (0, util_1.textoLocal)(manana)]);
        for (const r of filas) {
            await this.db.query('UPDATE reservas SET recordatorio_enviado = true WHERE id = $1', [r.id]);
            const m = P.recordatorio(this.datosCorreo(r));
            await this.correoConHistorial(r.id, { para: [r.solicitante_email], asunto: m.asunto, html: m.html }, 'recordatorio');
        }
        if (filas.length)
            this.log.log(`Recordatorios enviados: ${filas.length}`);
    }
};
exports.ReservasService = ReservasService;
__decorate([
    (0, schedule_1.Cron)(schedule_1.CronExpression.EVERY_30_MINUTES),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], ReservasService.prototype, "enviarRecordatorios", null);
exports.ReservasService = ReservasService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [db_service_1.DbService,
        correo_service_1.CorreoService,
        tiempo_real_gateway_1.TiempoRealGateway])
], ReservasService);
// ---------- Rutas /api/reservas y /api/reportes ----------
let ReservasController = class ReservasController {
    constructor(reservas) {
        this.reservas = reservas;
    }
    listar(desde, hasta) {
        return this.reservas.listar(desde, hasta);
    }
    mias(u) {
        return this.reservas.mias(u);
    }
    crear(u, body) {
        return this.reservas.crear(u, body || {});
    }
    aprobar(id, u) {
        return this.reservas.aprobar(id, u);
    }
    rechazar(id, u, body) {
        return this.reservas.rechazar(id, u, body?.motivo);
    }
    cancelar(id, u) {
        return this.reservas.cancelar(id, u);
    }
    solicitudes(u, desde, hasta, estado, espacio, q, segun) {
        return this.reservas.solicitudes(u, { desde, hasta, estado, espacio, q, segun });
    }
    solicitud(u, id) {
        return this.reservas.solicitud(u, id);
    }
    reportes(desde, hasta) {
        return this.reservas.reportes(desde, hasta);
    }
};
exports.ReservasController = ReservasController;
__decorate([
    (0, common_1.Get)('reservas'),
    __param(0, (0, common_1.Query)('desde')),
    __param(1, (0, common_1.Query)('hasta')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "listar", null);
__decorate([
    (0, common_1.Get)('reservas/mias'),
    __param(0, (0, auth_1.UsuarioActual)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "mias", null);
__decorate([
    (0, common_1.Post)('reservas'),
    __param(0, (0, auth_1.UsuarioActual)()),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Object]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "crear", null);
__decorate([
    (0, common_1.Patch)('reservas/:id/aprobar'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, auth_1.UsuarioActual)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "aprobar", null);
__decorate([
    (0, common_1.Patch)('reservas/:id/rechazar'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, auth_1.UsuarioActual)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, Object]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "rechazar", null);
__decorate([
    (0, common_1.Patch)('reservas/:id/cancelar'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, auth_1.UsuarioActual)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "cancelar", null);
__decorate([
    (0, common_1.Get)('solicitudes'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, auth_1.UsuarioActual)()),
    __param(1, (0, common_1.Query)('desde')),
    __param(2, (0, common_1.Query)('hasta')),
    __param(3, (0, common_1.Query)('estado')),
    __param(4, (0, common_1.Query)('espacio')),
    __param(5, (0, common_1.Query)('q')),
    __param(6, (0, common_1.Query)('segun')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, String, String, String, String, String, String]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "solicitudes", null);
__decorate([
    (0, common_1.Get)('solicitudes/:id'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, auth_1.UsuarioActual)()),
    __param(1, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, Number]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "solicitud", null);
__decorate([
    (0, common_1.Get)('reportes'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, common_1.Query)('desde')),
    __param(1, (0, common_1.Query)('hasta')),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, String]),
    __metadata("design:returntype", void 0)
], ReservasController.prototype, "reportes", null);
exports.ReservasController = ReservasController = __decorate([
    (0, common_1.Controller)(),
    (0, common_1.UseGuards)(auth_1.AuthGuard),
    __metadata("design:paramtypes", [ReservasService])
], ReservasController);
//# sourceMappingURL=reservas.js.map