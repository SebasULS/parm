"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AppModule = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const auth_1 = require("./auth");
const correo_service_1 = require("./correo.service");
const db_service_1 = require("./db.service");
const equipamiento_controller_1 = require("./equipamiento.controller");
const reservas_1 = require("./reservas");
const tiempo_real_gateway_1 = require("./tiempo-real.gateway");
const usuarios_controller_1 = require("./usuarios.controller");
let AppModule = class AppModule {
};
exports.AppModule = AppModule;
exports.AppModule = AppModule = __decorate([
    (0, common_1.Module)({
        imports: [schedule_1.ScheduleModule.forRoot()],
        controllers: [auth_1.AuthController, reservas_1.ReservasController, usuarios_controller_1.UsuariosController, equipamiento_controller_1.EquipamientoController, equipamiento_controller_1.OtrosController],
        providers: [db_service_1.DbService, auth_1.AuthService, auth_1.AuthGuard, correo_service_1.CorreoService, reservas_1.ReservasService, tiempo_real_gateway_1.TiempoRealGateway],
    })
], AppModule);
//# sourceMappingURL=app.module.js.map