import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import { AuthService, Usuario } from './auth';
import { CONFIG } from './config';

/** Solicitud que alguien está llenando en este momento (aún no enviada). */
export interface Borrador {
  socketId: string;
  usuarioId: number;
  nombre: string;
  espacioId: string;
  fecha: string;
  inicio: string;
  fin: string;
  desde: number;
}

export interface Notificacion {
  tipo: 'nueva' | 'aprobada' | 'rechazada' | 'cancelada';
  mensaje: string;
  reservaId: string;
}

const RE_FECHA = /^\d{4}-\d{2}-\d{2}$/;
const RE_HORA = /^\d{2}:\d{2}$/;
const VIDA_BORRADOR_MS = 15 * 60 * 1000;

/**
 * Tiempo real con Socket.IO:
 *  - Cada pestaña se identifica con su sesión (token) y entra a su sala personal.
 *  - Avisa a todos cuando cambia una reserva y envía notificaciones personales.
 *  - Comparte los "borradores": quién está llenando una solicitud y para qué horario,
 *    así varias personas pueden solicitar al mismo tiempo sabiendo si compiten por el mismo espacio.
 */
@WebSocketGateway({ cors: { origin: CONFIG.frontUrl, credentials: true } })
export class TiempoRealGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly borradores = new Map<string, Borrador>();
  private readonly conectados = new Map<string, number>(); // socketId -> usuarioId

  constructor(private readonly auth: AuthService) {}

  async handleConnection(cliente: Socket) {
    const token = (cliente.handshake.auth as { token?: string } | undefined)?.token;
    const usuario = token ? await this.auth.desdeToken(token) : undefined;
    if (!usuario) {
      cliente.emit('sesion:invalida');
      cliente.disconnect(true);
      return;
    }
    cliente.data.usuario = usuario;
    await cliente.join(`usuario:${usuario.id}`);
    if (usuario.rol === 'autoridad') await cliente.join('autoridades');
    this.conectados.set(cliente.id, usuario.id);
    cliente.emit('borradores', this.listaBorradores());
    this.emitirPresencia();
  }

  handleDisconnect(cliente: Socket) {
    this.conectados.delete(cliente.id);
    if (this.borradores.delete(cliente.id)) this.emitirBorradores();
    this.emitirPresencia();
  }

  @SubscribeMessage('borrador:actualizar')
  actualizarBorrador(@ConnectedSocket() cliente: Socket, @MessageBody() b: Partial<Borrador>) {
    const u = cliente.data.usuario as Usuario | undefined;
    if (!u || !b || typeof b.espacioId !== 'string' || !RE_FECHA.test(b.fecha || '') || !RE_HORA.test(b.inicio || '') || !RE_HORA.test(b.fin || '')) {
      return;
    }
    if (b.fin! <= b.inicio!) {
      this.quitarBorrador(cliente);
      return;
    }
    this.borradores.set(cliente.id, {
      socketId: cliente.id,
      usuarioId: u.id,
      nombre: u.nombre.split(/\s+/)[0] || 'Alguien',
      espacioId: b.espacioId,
      fecha: b.fecha!,
      inicio: b.inicio!,
      fin: b.fin!,
      desde: Date.now(),
    });
    this.emitirBorradores();
  }

  @SubscribeMessage('borrador:quitar')
  quitarBorrador(@ConnectedSocket() cliente: Socket) {
    if (this.borradores.delete(cliente.id)) this.emitirBorradores();
  }

  // ---------- Usados por ReservasService ----------

  avisarEquipamiento() {
    this.server?.emit('equipamiento:cambio', { en: Date.now() });
  }

  avisarCambio() {
    this.server?.emit('reservas:cambio', { en: Date.now() });
  }

  notificarUsuario(usuarioId: number, n: Notificacion) {
    this.server?.to(`usuario:${usuarioId}`).emit('notificacion', n);
  }

  notificarAutoridades(n: Notificacion) {
    this.server?.to('autoridades').emit('notificacion', n);
  }

  // ---------- Internos ----------

  private listaBorradores(): Borrador[] {
    const limite = Date.now() - VIDA_BORRADOR_MS;
    for (const [id, b] of this.borradores) if (b.desde < limite) this.borradores.delete(id);
    return [...this.borradores.values()];
  }

  private emitirBorradores() {
    this.server?.emit('borradores', this.listaBorradores());
  }

  private emitirPresencia() {
    this.server?.emit('presencia', { personas: new Set(this.conectados.values()).size });
  }
}
