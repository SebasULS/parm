"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TiempoRealGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const auth_1 = require("./auth");
const config_1 = require("./config");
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
let TiempoRealGateway = class TiempoRealGateway {
    constructor(auth) {
        this.auth = auth;
        this.borradores = new Map();
        this.conectados = new Map(); // socketId -> usuarioId
    }
    async handleConnection(cliente) {
        const token = cliente.handshake.auth?.token;
        const usuario = token ? await this.auth.desdeToken(token) : undefined;
        if (!usuario) {
            cliente.emit('sesion:invalida');
            cliente.disconnect(true);
            return;
        }
        cliente.data.usuario = usuario;
        await cliente.join(`usuario:${usuario.id}`);
        if (usuario.rol === 'autoridad')
            await cliente.join('autoridades');
        this.conectados.set(cliente.id, usuario.id);
        cliente.emit('borradores', this.listaBorradores());
        this.emitirPresencia();
    }
    handleDisconnect(cliente) {
        this.conectados.delete(cliente.id);
        if (this.borradores.delete(cliente.id))
            this.emitirBorradores();
        this.emitirPresencia();
    }
    actualizarBorrador(cliente, b) {
        const u = cliente.data.usuario;
        if (!u || !b || typeof b.espacioId !== 'string' || !RE_FECHA.test(b.fecha || '') || !RE_HORA.test(b.inicio || '') || !RE_HORA.test(b.fin || '')) {
            return;
        }
        if (b.fin <= b.inicio) {
            this.quitarBorrador(cliente);
            return;
        }
        this.borradores.set(cliente.id, {
            socketId: cliente.id,
            usuarioId: u.id,
            nombre: u.nombre.split(/\s+/)[0] || 'Alguien',
            espacioId: b.espacioId,
            fecha: b.fecha,
            inicio: b.inicio,
            fin: b.fin,
            desde: Date.now(),
        });
        this.emitirBorradores();
    }
    quitarBorrador(cliente) {
        if (this.borradores.delete(cliente.id))
            this.emitirBorradores();
    }
    // ---------- Usados por ReservasService ----------
    avisarEquipamiento() {
        this.server?.emit('equipamiento:cambio', { en: Date.now() });
    }
    avisarCambio() {
        this.server?.emit('reservas:cambio', { en: Date.now() });
    }
    notificarUsuario(usuarioId, n) {
        this.server?.to(`usuario:${usuarioId}`).emit('notificacion', n);
    }
    notificarAutoridades(n) {
        this.server?.to('autoridades').emit('notificacion', n);
    }
    // ---------- Internos ----------
    listaBorradores() {
        const limite = Date.now() - VIDA_BORRADOR_MS;
        for (const [id, b] of this.borradores)
            if (b.desde < limite)
                this.borradores.delete(id);
        return [...this.borradores.values()];
    }
    emitirBorradores() {
        this.server?.emit('borradores', this.listaBorradores());
    }
    emitirPresencia() {
        this.server?.emit('presencia', { personas: new Set(this.conectados.values()).size });
    }
};
exports.TiempoRealGateway = TiempoRealGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", Function)
], TiempoRealGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('borrador:actualizar'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Function, Object]),
    __metadata("design:returntype", void 0)
], TiempoRealGateway.prototype, "actualizarBorrador", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('borrador:quitar'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Function]),
    __metadata("design:returntype", void 0)
], TiempoRealGateway.prototype, "quitarBorrador", null);
exports.TiempoRealGateway = TiempoRealGateway = __decorate([
    (0, websockets_1.WebSocketGateway)({ cors: { origin: config_1.CONFIG.frontUrl, credentials: true } }),
    __metadata("design:paramtypes", [auth_1.AuthService])
], TiempoRealGateway);
//# sourceMappingURL=tiempo-real.gateway.js.map