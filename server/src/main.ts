import { CONFIG } from './config'; // primero: carga .env y fija la zona horaria
import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.setGlobalPrefix('api');
  app.enableCors({ origin: CONFIG.frontUrl, credentials: true });
  const log = new Logger('API');

  // En producción la API también entrega el front compilado (carpeta dist/ de la raíz, "pnpm build").
  // Así todo vive en un solo servicio y una sola dirección. En desarrollo no existe y lo sirve Vite.
  const front = path.resolve(process.env.FRONT_DIST || path.join(__dirname, '..', '..', 'dist'));
  const indice = path.join(front, 'index.html');
  if (fs.existsSync(indice)) {
    app.useStaticAssets(front, { index: false, maxAge: '1h' });
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api') || req.path.startsWith('/socket.io')) return next();
      res.sendFile(indice);
    });
    log.log(`Sirviendo el front desde ${front}`);
  }

  await app.listen(CONFIG.puerto, '0.0.0.0');
  log.log(`API lista en http://localhost:${CONFIG.puerto}/api`);
  log.log(`Correo: modo "${CONFIG.correo.driver}" · Login con Google: ${CONFIG.googleClientId ? 'activado' : 'sin configurar (solo contraseña)'}`);
}
bootstrap();
