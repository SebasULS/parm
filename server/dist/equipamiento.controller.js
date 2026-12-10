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
exports.OtrosController = exports.EquipamientoController = void 0;
const common_1 = require("@nestjs/common");
const auth_1 = require("./auth");
const config_1 = require("./config");
const db_service_1 = require("./db.service");
const tiempo_real_gateway_1 = require("./tiempo-real.gateway");
const COLUMNAS = `id, espacio_id AS "espacioId", nombre`;
/** Catálogo de equipamiento por espacio. Todos lo ven; solo la autoridad lo cambia. */
let EquipamientoController = class EquipamientoController {
    constructor(db, tiempoReal) {
        this.db = db;
        this.tiempoReal = tiempoReal;
    }
    listar() {
        return this.db.query(`SELECT ${COLUMNAS} FROM equipos ORDER BY espacio_id, id`);
    }
    async agregar(body) {
        const nombre = String(body?.nombre || '').replace(/\s+/g, ' ').trim();
        if (!nombre || nombre.length > 60)
            throw new common_1.BadRequestException('Escribe un nombre de hasta 60 caracteres.');
        const espacio = await this.db.uno('SELECT 1 FROM espacios WHERE id = $1', [body?.espacioId]);
        if (!espacio)
            throw new common_1.BadRequestException('Espacio no válido.');
        const repetido = await this.db.uno('SELECT 1 FROM equipos WHERE espacio_id = $1 AND lower(nombre) = lower($2)', [body.espacioId, nombre]);
        if (repetido)
            throw new common_1.ConflictException(`«${nombre}» ya está en este espacio.`);
        const nuevo = await this.db.uno(`INSERT INTO equipos (espacio_id, nombre) VALUES ($1, $2) RETURNING ${COLUMNAS}`, [body.espacioId, nombre]);
        this.tiempoReal.avisarEquipamiento();
        return nuevo;
    }
    async quitar(id) {
        // Las reservas guardan el nombre del equipo como texto: su historial no se pierde.
        const borrado = await this.db.uno(`DELETE FROM equipos WHERE id = $1 RETURNING ${COLUMNAS}`, [id]);
        if (!borrado)
            throw new common_1.NotFoundException('Ese equipo ya no existe.');
        this.tiempoReal.avisarEquipamiento();
        return borrado;
    }
};
exports.EquipamientoController = EquipamientoController;
__decorate([
    (0, common_1.Get)(),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], EquipamientoController.prototype, "listar", null);
__decorate([
    (0, common_1.Post)(),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], EquipamientoController.prototype, "agregar", null);
__decorate([
    (0, common_1.Delete)(':id'),
    (0, auth_1.Roles)('autoridad'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", Promise)
], EquipamientoController.prototype, "quitar", null);
exports.EquipamientoController = EquipamientoController = __decorate([
    (0, common_1.Controller)('equipamiento'),
    (0, common_1.UseGuards)(auth_1.AuthGuard),
    __metadata("design:paramtypes", [db_service_1.DbService,
        tiempo_real_gateway_1.TiempoRealGateway])
], EquipamientoController);
/** Enlaces del apartado "Otros" del menú (solo autoridad). */
let OtrosController = class OtrosController {
    enlaces() {
        return { asistenciaUrl: config_1.CONFIG.asistenciaUrl, paginaUrl: config_1.CONFIG.frontUrl };
    }
};
exports.OtrosController = OtrosController;
__decorate([
    (0, common_1.Get)('enlaces'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], OtrosController.prototype, "enlaces", null);
exports.OtrosController = OtrosController = __decorate([
    (0, common_1.Controller)('otros'),
    (0, common_1.UseGuards)(auth_1.AuthGuard),
    (0, auth_1.Roles)('autoridad')
], OtrosController);
//# sourceMappingURL=equipamiento.controller.js.map