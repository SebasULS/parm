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
exports.UsuariosController = void 0;
const common_1 = require("@nestjs/common");
const auth_1 = require("./auth");
const config_1 = require("./config");
const db_service_1 = require("./db.service");
let UsuariosController = class UsuariosController {
    constructor(db) {
        this.db = db;
    }
    listar() {
        return this.db.query(`SELECT u.id, u.email, u.nombre, u.rol, u.tipo, u.foto, u.creado_en AS "creadoEn", u.ultimo_acceso AS "ultimoAcceso",
              (u.password_hash IS NOT NULL) AS "tieneClave",
              count(r.id)::int AS reservas
         FROM usuarios u LEFT JOIN reservas r ON r.usuario_id = u.id
        GROUP BY u.id
        ORDER BY (u.rol = 'autoridad') DESC, u.nombre`);
    }
    async actualizar(id, body, yo) {
        if (body.rol !== undefined && !config_1.ROLES.includes(body.rol))
            throw new common_1.BadRequestException('Rol no válido.');
        if (body.tipo !== undefined && !config_1.TIPOS_USUARIO.includes(body.tipo))
            throw new common_1.BadRequestException('Tipo no válido.');
        if (id === yo.id && body.rol && body.rol !== 'autoridad') {
            throw new common_1.BadRequestException('No puedes quitarte tus propios permisos de autoridad.');
        }
        const u = await this.db.uno(`UPDATE usuarios SET rol = COALESCE($2, rol), tipo = COALESCE($3, tipo) WHERE id = $1
       RETURNING id, email, nombre, rol, tipo, foto`, [id, body.rol ?? null, body.tipo ?? null]);
        if (!u)
            throw new common_1.NotFoundException('Usuario no encontrado.');
        return u;
    }
};
exports.UsuariosController = UsuariosController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], UsuariosController.prototype, "listar", null);
__decorate([
    (0, common_1.Patch)(':id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __param(2, (0, auth_1.UsuarioActual)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, Object]),
    __metadata("design:returntype", Promise)
], UsuariosController.prototype, "actualizar", null);
exports.UsuariosController = UsuariosController = __decorate([
    (0, common_1.Controller)('usuarios'),
    (0, common_1.UseGuards)(auth_1.AuthGuard),
    (0, auth_1.Roles)('autoridad'),
    __metadata("design:paramtypes", [db_service_1.DbService])
], UsuariosController);
//# sourceMappingURL=usuarios.controller.js.map