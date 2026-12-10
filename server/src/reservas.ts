import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  ForbiddenException,
  Get,
  Injectable,
  Logger,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { AuthGuard, Roles, Usuario, UsuarioActual } from './auth';
import { TIPOS_USUARIO } from './config';
import { Correo, CorreoService } from './correo.service';
import { DbService } from './db.service';
import * as P from './plantillas';
import { TiempoRealGateway } from './tiempo-real.gateway';
import { aMinutos, codigoReserva, fechaHora, textoLocal } from './util';

// ---------- Reglas de negocio ----------
export const REGLAS = {
  aperturaMin: 7 * 60,
  cierreMin: 22 * 60,
  anticipacionHoras: 24,
  cancelacionHoras: 24,
  duracionMinMin: 30,
  duracionMaxHoras: 8,
};

interface FilaReserva {
  id: number;
  espacio_id: string;
  espacio_nombre: string;
  espacio_corto: string;
  capacidad: number;
  usuario_id: number;
  solicitante: string;
  solicitante_email: string;
  titulo: string;
  tipo: string;
  rol_solicitante: string;
  fecha: string;
  inicio: string;
  fin: string;
  aforo: number;
  equipamiento: string[];
  descripcion: string | null;
  estado: 'pendiente' | 'aprobada' | 'rechazada' | 'cancelada';
  motivo: string | null;
  creado_en: Date;
  revisado_en: Date | null;
}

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

export interface NuevaReserva {
  espacioId: string;
  titulo: string;
  tipo: string;
  rol: string;
  fecha: string;
  inicio: string;
  fin: string;
  aforo: number;
  equipamiento?: string[];
  descripcion?: string;
}

@Injectable()
export class ReservasService {
  private readonly log = new Logger('Reservas');

  constructor(
    private readonly db: DbService,
    private readonly correo: CorreoService,
    private readonly tiempoReal: TiempoRealGateway,
  ) {}

  /** Forma que usa el front */
  aJson(r: FilaReserva) {
    return {
      id: String(r.id),
      codigo: codigoReserva(r.id),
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

  private datosCorreo(r: FilaReserva): P.DatosCorreo {
    return {
      codigo: codigoReserva(r.id),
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

  private async fila(id: number) {
    const r = await this.db.uno<FilaReserva>(`${SELECT} WHERE r.id = $1`, [id]);
    if (!r) throw new NotFoundException('Reserva no encontrada.');
    return r;
  }

  private autoridades() {
    return this.db.query<{ email: string; nombre: string }>(`SELECT email, nombre FROM usuarios WHERE rol = 'autoridad'`);
  }

  /** Guarda un paso en el historial de la solicitud (reporte individual). */
  private async evento(reservaId: number, tipo: string, usuarioId: number | null, detalle?: string | null) {
    try {
      await this.db.query('INSERT INTO reserva_eventos (reserva_id, tipo, usuario_id, detalle) VALUES ($1, $2, $3, $4)', [
        reservaId,
        tipo,
        usuarioId,
        detalle ?? null,
      ]);
    } catch (e) {
      this.log.warn(`No se pudo guardar el historial de ${codigoReserva(reservaId)}: ${(e as Error).message}`);
    }
  }

  /** Envía el correo en segundo plano y lo anota en el historial. */
  private correoConHistorial(reservaId: number, c: Correo, tipo: 'correo' | 'recordatorio' = 'correo') {
    return this.correo.enviar(c).then((ok) =>
      this.evento(reservaId, tipo, null, `${c.asunto} → ${c.para.join(', ')}${ok ? '' : ' (no se pudo enviar)'}`),
    );
  }

  async listar(desde: string, hasta: string) {
    if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta)) throw new BadRequestException('Rango de fechas no válido.');
    const filas = await this.db.query<FilaReserva>(`${SELECT} WHERE r.fecha BETWEEN $1 AND $2 ORDER BY r.fecha, r.inicio`, [desde, hasta]);
    return filas.map((r) => this.aJson(r));
  }

  async mias(u: Usuario) {
    const filas = await this.db.query<FilaReserva>(`${SELECT} WHERE r.usuario_id = $1 ORDER BY r.fecha DESC, r.inicio DESC`, [u.id]);
    return filas.map((r) => this.aJson(r));
  }

  async crear(u: Usuario, b: NuevaReserva) {
    // --- Validación ---
    const titulo = (b.titulo || '').trim();
    const tipo = (b.tipo || '').trim();
    const errores: string[] = [];
    const espacio = await this.db.uno<{ id: string; capacidad: number }>('SELECT id, capacidad FROM espacios WHERE id = $1', [b.espacioId]);
    if (!espacio) throw new BadRequestException('El espacio no existe.');
    if (!titulo || titulo.length > 120) errores.push('Escribe un nombre para el evento (máximo 120 caracteres).');
    if (!tipo || tipo.length > 40) errores.push('Indica el tipo de actividad.');
    if (!(TIPOS_USUARIO as readonly string[]).includes(b.rol)) errores.push('Indica si solicitas como Alumno, Docente o Administrativo.');
    if (!RE_FECHA.test(b.fecha || '') || !RE_HORA.test(b.inicio || '') || !RE_HORA.test(b.fin || '')) {
      throw new BadRequestException('Completa la fecha y el horario.');
    }
    const ini = aMinutos(b.inicio);
    const fin = aMinutos(b.fin);
    if (fin <= ini) errores.push('La hora de fin debe ser posterior a la de inicio.');
    if (ini < REGLAS.aperturaMin || fin > REGLAS.cierreMin) errores.push('El horario debe estar entre 07:00 y 22:00.');
    if (fin > ini && fin - ini < REGLAS.duracionMinMin) errores.push('La reserva mínima es de 30 minutos.');
    if (fin - ini > REGLAS.duracionMaxHoras * 60) errores.push('La reserva máxima es de 8 horas por solicitud.');
    const horasFaltan = (fechaHora(b.fecha, b.inicio).getTime() - Date.now()) / 36e5;
    if (horasFaltan < REGLAS.anticipacionHoras) errores.push('Se requiere al menos 24 horas de anticipación.');
    const aforo = Number(b.aforo);
    if (!Number.isInteger(aforo) || aforo < 1) errores.push('Indica el aforo estimado.');
    else if (aforo > espacio.capacidad) errores.push(`El aforo supera la capacidad del espacio (${espacio.capacidad}).`);
    if (errores.length) throw new BadRequestException(errores);

    const cruce = await this.db.uno<{ titulo: string; inicio: string; fin: string }>(
      `SELECT titulo, to_char(inicio,'HH24:MI') AS inicio, to_char(fin,'HH24:MI') AS fin FROM reservas
        WHERE espacio_id = $1 AND fecha = $2 AND estado = 'aprobada' AND inicio < $4::time AND $3::time < fin LIMIT 1`,
      [b.espacioId, b.fecha, b.inicio, b.fin],
    );
    if (cruce) throw new ConflictException(`El horario se cruza con «${cruce.titulo}» (${cruce.inicio}–${cruce.fin}), que ya está aprobada.`);

    const catalogo = new Set(
      (await this.db.query<{ nombre: string }>('SELECT nombre FROM equipos WHERE espacio_id = $1', [b.espacioId])).map((x) => x.nombre),
    );
    const equipamiento = Array.isArray(b.equipamiento) ? [...new Set(b.equipamiento.map(String))].filter((n) => catalogo.has(n)) : [];
    const nueva = await this.db.uno<{ id: number }>(
      `INSERT INTO reservas (espacio_id, usuario_id, titulo, tipo, rol_solicitante, fecha, inicio, fin, aforo, equipamiento, descripcion)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING id`,
      [b.espacioId, u.id, titulo, tipo, b.rol, b.fecha, b.inicio, b.fin, aforo, equipamiento, b.descripcion?.trim() || null],
    );
    const r = await this.fila(nueva!.id);
    await this.evento(r.id, 'creada', u.id);
    this.tiempoReal.avisarCambio();
    this.tiempoReal.notificarAutoridades({
      tipo: 'nueva',
      reservaId: String(r.id),
      mensaje: `Nueva solicitud ${codigoReserva(r.id)} de ${r.solicitante}: «${r.titulo}» (${r.espacio_corto}).`,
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

  async aprobar(id: number, autoridad: Usuario) {
    const actual = await this.fila(id);
    if (actual.estado !== 'pendiente') throw new BadRequestException(`La solicitud ya está ${actual.estado}.`);
    try {
      await this.db.query(
        `UPDATE reservas SET estado = 'aprobada', motivo = NULL, revisado_por = $2, revisado_en = now() WHERE id = $1 AND estado = 'pendiente'`,
        [id, autoridad.id],
      );
    } catch (e) {
      if ((e as { code?: string }).code === '23P01') {
        throw new ConflictException('No se puede aprobar: ya hay una reserva aprobada en ese horario y espacio.');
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

  async rechazar(id: number, autoridad: Usuario, motivo?: string) {
    const actual = await this.fila(id);
    if (actual.estado !== 'pendiente') throw new BadRequestException(`La solicitud ya está ${actual.estado}.`);
    await this.db.query(
      `UPDATE reservas SET estado = 'rechazada', motivo = $3, revisado_por = $2, revisado_en = now() WHERE id = $1`,
      [id, autoridad.id, motivo?.trim().slice(0, 500) || null],
    );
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

  async cancelar(id: number, u: Usuario) {
    const actual = await this.fila(id);
    const esDueno = actual.usuario_id === u.id;
    if (!esDueno && u.rol !== 'autoridad') throw new ForbiddenException('Solo puedes cancelar tus propias reservas.');
    if (actual.estado !== 'pendiente' && actual.estado !== 'aprobada') throw new BadRequestException(`La reserva ya está ${actual.estado}.`);
    if (u.rol !== 'autoridad') {
      const horas = (fechaHora(actual.fecha, actual.inicio).getTime() - Date.now()) / 36e5;
      if (horas < REGLAS.cancelacionHoras) {
        throw new BadRequestException('Solo se puede cancelar hasta 24 horas antes del inicio. Comunícate con la autoridad.');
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

  async reportes(desde: string, hasta: string) {
    if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta) || desde > hasta) throw new BadRequestException('Rango de fechas no válido.');
    const p = [desde, hasta];
    const [estados, espacios, tipos, solicitantes, dias] = await Promise.all([
      this.db.query<{ estado: string; n: number }>(
        `SELECT estado, count(*)::int AS n FROM reservas WHERE fecha BETWEEN $1 AND $2 GROUP BY estado`,
        p,
      ),
      this.db.query(
        `SELECT e.id, e.corto, e.capacidad,
                count(r.id)::int AS reservas,
                COALESCE(round(sum(EXTRACT(EPOCH FROM (r.fin - r.inicio)) / 3600)::numeric, 1), 0)::float AS horas,
                COALESCE(sum(r.aforo), 0)::int AS asistentes
           FROM espacios e
           LEFT JOIN reservas r ON r.espacio_id = e.id AND r.estado = 'aprobada' AND r.fecha BETWEEN $1 AND $2
          GROUP BY e.id ORDER BY e.capacidad`,
        p,
      ),
      this.db.query(
        `SELECT tipo, count(*)::int AS cantidad FROM reservas
          WHERE fecha BETWEEN $1 AND $2 AND estado IN ('aprobada','pendiente') GROUP BY tipo ORDER BY cantidad DESC`,
        p,
      ),
      this.db.query(
        `SELECT u.nombre, u.email, count(*)::int AS cantidad FROM reservas r JOIN usuarios u ON u.id = r.usuario_id
          WHERE r.fecha BETWEEN $1 AND $2 GROUP BY u.id ORDER BY cantidad DESC LIMIT 5`,
        p,
      ),
      this.db.uno<{ n: number }>(`SELECT ($2::date - $1::date + 1)::int AS n`, p),
    ]);
    const horasDisponibles = (dias?.n || 1) * ((REGLAS.cierreMin - REGLAS.aperturaMin) / 60);
    const totales: Record<string, number> = { total: 0, pendiente: 0, aprobada: 0, rechazada: 0, cancelada: 0 };
    for (const e of estados) {
      totales[e.estado] = e.n;
      totales.total += e.n;
    }
    return {
      desde,
      hasta,
      dias: dias?.n || 1,
      totales,
      espacios: espacios.map((e: { horas: number }) => ({ ...e, ocupacion: Math.round((e.horas / horasDisponibles) * 1000) / 10 })),
      tipos,
      solicitantes,
    };
  }

  // ---------- Reportes por solicitud ----------

  async solicitudes(
    u: Usuario,
    f: { desde?: string; hasta?: string; estado?: string; espacio?: string; q?: string; segun?: string },
  ) {
    const desde = f.desde || '2000-01-01';
    const hasta = f.hasta || '2100-12-31';
    if (!RE_FECHA.test(desde) || !RE_FECHA.test(hasta)) throw new BadRequestException('Rango de fechas no válido.');
    const estados = ['pendiente', 'aprobada', 'rechazada', 'cancelada'];
    const estado = f.estado && estados.includes(f.estado) ? f.estado : '';
    // "solicitud" = cuándo se envió; "evento" = cuándo se realiza
    const columnaFecha = f.segun === 'evento' ? 'r.fecha' : "(r.creado_en AT TIME ZONE 'America/Lima')::date";
    const filas = await this.db.query<FilaReserva & { revisor: string | null; horas_respuesta: number | null }>(
      `SELECT r.id, r.espacio_id, e.nombre AS espacio_nombre, e.corto AS espacio_corto, e.capacidad,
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
        LIMIT 1000`,
      [desde, hasta, estado, f.espacio || '', (f.q || '').trim(), u.rol === 'autoridad' ? null : u.id],
    );
    return filas.map((r) => ({ ...this.aJson(r), revisor: r.revisor, horasRespuesta: r.horas_respuesta }));
  }

  async solicitud(u: Usuario, id: number) {
    const r = await this.fila(id);
    if (u.rol !== 'autoridad' && r.usuario_id !== u.id) throw new ForbiddenException('Solo puedes ver tus propias solicitudes.');
    const extra = await this.db.uno<{ revisor: string | null; revisor_email: string | null; horas_respuesta: number | null }>(
      `SELECT rv.nombre AS revisor, rv.email AS revisor_email,
              round((EXTRACT(EPOCH FROM (r.revisado_en - r.creado_en)) / 3600)::numeric, 1)::float AS horas_respuesta
         FROM reservas r LEFT JOIN usuarios rv ON rv.id = r.revisado_por WHERE r.id = $1`,
      [id],
    );
    const eventos = await this.db.query(
      `SELECT ev.id, ev.tipo, ev.detalle, ev.creado_en AS "creadoEn", us.nombre AS usuario
         FROM reserva_eventos ev LEFT JOIN usuarios us ON us.id = ev.usuario_id
        WHERE ev.reserva_id = $1 ORDER BY ev.creado_en, ev.id`,
      [id],
    );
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
  @Cron(CronExpression.EVERY_30_MINUTES)
  async enviarRecordatorios() {
    const ahora = new Date();
    const manana = new Date(ahora.getTime() + 24 * 36e5);
    const filas = await this.db.query<FilaReserva>(
      `${SELECT} WHERE r.estado = 'aprobada' AND NOT r.recordatorio_enviado
         AND (r.fecha + r.inicio) BETWEEN $1::timestamp AND $2::timestamp`,
      [textoLocal(ahora), textoLocal(manana)],
    );
    for (const r of filas) {
      await this.db.query('UPDATE reservas SET recordatorio_enviado = true WHERE id = $1', [r.id]);
      const m = P.recordatorio(this.datosCorreo(r));
      await this.correoConHistorial(r.id, { para: [r.solicitante_email], asunto: m.asunto, html: m.html }, 'recordatorio');
    }
    if (filas.length) this.log.log(`Recordatorios enviados: ${filas.length}`);
  }
}

// ---------- Rutas /api/reservas y /api/reportes ----------

@Controller()
@UseGuards(AuthGuard)
export class ReservasController {
  constructor(private readonly reservas: ReservasService) {}

  @Get('reservas')
  listar(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.reservas.listar(desde, hasta);
  }

  @Get('reservas/mias')
  mias(@UsuarioActual() u: Usuario) {
    return this.reservas.mias(u);
  }

  @Post('reservas')
  crear(@UsuarioActual() u: Usuario, @Body() body: NuevaReserva) {
    return this.reservas.crear(u, body || ({} as NuevaReserva));
  }

  @Patch('reservas/:id/aprobar')
  @Roles('autoridad')
  aprobar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() u: Usuario) {
    return this.reservas.aprobar(id, u);
  }

  @Patch('reservas/:id/rechazar')
  @Roles('autoridad')
  rechazar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() u: Usuario, @Body() body: { motivo?: string }) {
    return this.reservas.rechazar(id, u, body?.motivo);
  }

  @Patch('reservas/:id/cancelar')
  cancelar(@Param('id', ParseIntPipe) id: number, @UsuarioActual() u: Usuario) {
    return this.reservas.cancelar(id, u);
  }

  @Get('solicitudes')
  @Roles('autoridad')
  solicitudes(
    @UsuarioActual() u: Usuario,
    @Query('desde') desde?: string,
    @Query('hasta') hasta?: string,
    @Query('estado') estado?: string,
    @Query('espacio') espacio?: string,
    @Query('q') q?: string,
    @Query('segun') segun?: string,
  ) {
    return this.reservas.solicitudes(u, { desde, hasta, estado, espacio, q, segun });
  }

  @Get('solicitudes/:id')
  @Roles('autoridad')
  solicitud(@UsuarioActual() u: Usuario, @Param('id', ParseIntPipe) id: number) {
    return this.reservas.solicitud(u, id);
  }

  @Get('reportes')
  @Roles('autoridad')
  reportes(@Query('desde') desde: string, @Query('hasta') hasta: string) {
    return this.reservas.reportes(desde, hasta);
  }
}
