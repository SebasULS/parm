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
exports.AuthController = exports.UsuarioActual = exports.AuthGuard = exports.Roles = exports.CLAVE_ROLES = exports.AuthService = void 0;
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const bcrypt = __importStar(require("bcryptjs"));
const google_auth_library_1 = require("google-auth-library");
const jwt = __importStar(require("jsonwebtoken"));
const config_1 = require("./config");
const db_service_1 = require("./db.service");
const COLUMNAS = 'id, email, nombre, rol, tipo, foto';
let AuthService = class AuthService {
    constructor(db) {
        this.db = db;
        this.google = new google_auth_library_1.OAuth2Client();
    }
    esDelDominio(email) {
        return email.toLowerCase().endsWith('@' + config_1.CONFIG.dominio);
    }
    sesion(u) {
        const token = jwt.sign({ sub: u.id }, config_1.CONFIG.jwtSecret, { expiresIn: '8h' });
        return { token, usuario: u };
    }
    async conGoogle(credential) {
        if (!config_1.CONFIG.googleClientId) {
            throw new common_1.BadRequestException('El inicio con Google aún no está configurado (falta GOOGLE_CLIENT_ID en server/.env).');
        }
        const ticket = await this.google.verifyIdToken({ idToken: credential, audience: config_1.CONFIG.googleClientId }).catch(() => {
            throw new common_1.UnauthorizedException('No se pudo verificar tu cuenta de Google. Inténtalo otra vez.');
        });
        const datos = ticket.getPayload();
        const email = (datos?.email || '').toLowerCase();
        if (!email || !datos?.email_verified)
            throw new common_1.UnauthorizedException('Tu cuenta de Google no tiene un correo verificado.');
        if (!this.esDelDominio(email) || (datos.hd || '').toLowerCase() !== config_1.CONFIG.dominio) {
            throw new common_1.ForbiddenException(`Solo se puede ingresar con una cuenta institucional @${config_1.CONFIG.dominio}.`);
        }
        const rolInicial = config_1.CONFIG.autoridades.includes(email) ? 'autoridad' : 'solicitante';
        const u = await this.db.uno(`INSERT INTO usuarios (email, nombre, foto, rol, ultimo_acceso) VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (email) DO UPDATE SET
         nombre = EXCLUDED.nombre,
         foto = EXCLUDED.foto,
         ultimo_acceso = now(),
         rol = CASE WHEN EXCLUDED.rol = 'autoridad' THEN 'autoridad' ELSE usuarios.rol END
       RETURNING ${COLUMNAS}`, [email, datos.name || email.split('@')[0], datos.picture || null, rolInicial]);
        return this.sesion(u);
    }
    async conPassword(emailIn, password) {
        const email = emailIn.trim().toLowerCase();
        if (!this.esDelDominio(email))
            throw new common_1.ForbiddenException(`Usa tu correo institucional @${config_1.CONFIG.dominio}.`);
        const u = await this.db.uno(`SELECT ${COLUMNAS}, password_hash FROM usuarios WHERE email = $1`, [email]);
        if (!u || !u.password_hash || !(await bcrypt.compare(password, u.password_hash))) {
            throw new common_1.UnauthorizedException('Correo o contraseña incorrectos. Si tienes cuenta de Google institucional, usa ese botón.');
        }
        await this.db.query('UPDATE usuarios SET ultimo_acceso = now() WHERE id = $1', [u.id]);
        const { password_hash: _omitir, ...usuario } = u;
        return this.sesion(usuario);
    }
    async desdeToken(token) {
        try {
            const datos = jwt.verify(token, config_1.CONFIG.jwtSecret);
            return await this.db.uno(`SELECT ${COLUMNAS} FROM usuarios WHERE id = $1`, [datos.sub]);
        }
        catch {
            return undefined;
        }
    }
};
exports.AuthService = AuthService;
exports.AuthService = AuthService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [db_service_1.DbService])
], AuthService);
// ---------- Guard de sesión y roles ----------
exports.CLAVE_ROLES = 'roles';
const Roles = (...roles) => (0, common_1.SetMetadata)(exports.CLAVE_ROLES, roles);
exports.Roles = Roles;
let AuthGuard = class AuthGuard {
    constructor(auth, reflector) {
        this.auth = auth;
        this.reflector = reflector;
    }
    async canActivate(ctx) {
        const req = ctx.switchToHttp().getRequest();
        const cabecera = req.headers['authorization'] || '';
        const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : '';
        if (!token)
            throw new common_1.UnauthorizedException('Inicia sesión para continuar.');
        const usuario = await this.auth.desdeToken(token);
        if (!usuario)
            throw new common_1.UnauthorizedException('Tu sesión expiró. Vuelve a iniciar sesión.');
        req.usuario = usuario;
        const roles = this.reflector.getAllAndOverride(exports.CLAVE_ROLES, [ctx.getHandler(), ctx.getClass()]);
        if (roles?.length && !roles.includes(usuario.rol)) {
            throw new common_1.ForbiddenException('Solo una autoridad puede realizar esta acción.');
        }
        return true;
    }
};
exports.AuthGuard = AuthGuard;
exports.AuthGuard = AuthGuard = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [AuthService,
        core_1.Reflector])
], AuthGuard);
exports.UsuarioActual = (0, common_1.createParamDecorator)((_, ctx) => {
    return ctx.switchToHttp().getRequest().usuario;
});
// ---------- Rutas /api/auth ----------
let AuthController = class AuthController {
    constructor(auth) {
        this.auth = auth;
    }
    config() {
        return { googleClientId: config_1.CONFIG.googleClientId, dominio: config_1.CONFIG.dominio };
    }
    google(body) {
        if (!body?.credential)
            throw new common_1.BadRequestException('Falta la credencial de Google.');
        return this.auth.conGoogle(body.credential);
    }
    login(body) {
        if (!body?.email || !body?.password)
            throw new common_1.BadRequestException('Escribe tu correo y tu contraseña.');
        return this.auth.conPassword(body.email, body.password);
    }
    me(u) {
        return u;
    }
};
exports.AuthController = AuthController;
__decorate([
    (0, common_1.Get)('config'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "config", null);
__decorate([
    (0, common_1.Post)('google'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "google", null);
__decorate([
    (0, common_1.Post)('login'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "login", null);
__decorate([
    (0, common_1.Get)('me'),
    (0, common_1.UseGuards)(AuthGuard),
    __param(0, (0, exports.UsuarioActual)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], AuthController.prototype, "me", null);
exports.AuthController = AuthController = __decorate([
    (0, common_1.Controller)('auth'),
    __metadata("design:paramtypes", [AuthService])
], AuthController);
//# sourceMappingURL=auth.js.map