"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("./config"); // primero: carga .env y fija la zona horaria
require("reflect-metadata");
const common_1 = require("@nestjs/common");
const core_1 = require("@nestjs/core");
const node_fs_1 = __importDefault(require("node:fs"));
const node_path_1 = __importDefault(require("node:path"));
const app_module_1 = require("./app.module");
async function bootstrap() {
    const app = await core_1.NestFactory.create(app_module_1.AppModule);
    app.setGlobalPrefix('api');
    app.enableCors({ origin: config_1.CONFIG.frontUrl, credentials: true });
    const log = new common_1.Logger('API');
    // En producción la API también entrega el front compilado (carpeta dist/ de la raíz, "pnpm build").
    // Así todo vive en un solo servicio y una sola dirección. En desarrollo no existe y lo sirve Vite.
    const front = node_path_1.default.resolve(process.env.FRONT_DIST || node_path_1.default.join(__dirname, '..', '..', 'dist'));
    const indice = node_path_1.default.join(front, 'index.html');
    if (node_fs_1.default.existsSync(indice)) {
        app.useStaticAssets(front, { index: false, maxAge: '1h' });
        app.use((req, res, next) => {
            if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io'))
                return next();
            res.sendFile(indice);
        });
        log.log(`Sirviendo el front desde ${front}`);
    }
    await app.listen(config_1.CONFIG.puerto, '0.0.0.0');
    log.log(`API lista en http://localhost:${config_1.CONFIG.puerto}/api`);
    log.log(`Correo: modo "${config_1.CONFIG.correo.driver}" · Login con Google: ${config_1.CONFIG.googleClientId ? 'activado' : 'sin configurar (solo contraseña)'}`);
}
bootstrap();
//# sourceMappingURL=main.js.map