"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.DbService = void 0;
const common_1 = require("@nestjs/common");
const pg_1 = require("pg");
const config_1 = require("./config");
// Las fechas (DATE) se devuelven como texto 'YYYY-MM-DD', sin convertir a zona horaria.
pg_1.types.setTypeParser(1082, (v) => v);
let DbService = class DbService {
    constructor() {
        this.log = new common_1.Logger('BaseDeDatos');
        this.pool = new pg_1.Pool(config_1.CONFIG.db);
    }
    async onModuleInit() {
        try {
            await this.pool.query('SELECT 1 FROM reservas LIMIT 1');
            this.log.log(`Conectado a PostgreSQL (${config_1.CONFIG.db.database})`);
        }
        catch (e) {
            this.log.error(`No se pudo usar la base de datos "${config_1.CONFIG.db.database}": ${e.message}. ` +
                '¿Ejecutaste "pnpm db:setup" y pusiste DB_PASSWORD en server/.env?');
        }
    }
    async onModuleDestroy() {
        await this.pool.end();
    }
    async query(sql, params = []) {
        const r = await this.pool.query(sql, params);
        return r.rows;
    }
    async uno(sql, params = []) {
        const filas = await this.query(sql, params);
        return filas[0];
    }
    async transaccion(fn) {
        const c = await this.pool.connect();
        try {
            await c.query('BEGIN');
            const r = await fn(c);
            await c.query('COMMIT');
            return r;
        }
        catch (e) {
            await c.query('ROLLBACK');
            throw e;
        }
        finally {
            c.release();
        }
    }
};
exports.DbService = DbService;
exports.DbService = DbService = __decorate([
    (0, common_1.Injectable)()
], DbService);
//# sourceMappingURL=db.service.js.map