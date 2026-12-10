import {
  BadRequestException,
  Body,
  CanActivate,
  Controller,
  ExecutionContext,
  ForbiddenException,
  Get,
  Injectable,
  Post,
  SetMetadata,
  UnauthorizedException,
  UseGuards,
  createParamDecorator,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import * as bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import * as jwt from 'jsonwebtoken';
import { CONFIG, RolSistema } from './config';
import { DbService } from './db.service';

export interface Usuario {
  id: number;
  email: string;
  nombre: string;
  rol: RolSistema;
  tipo: string;
  foto: string | null;
}

const COLUMNAS = 'id, email, nombre, rol, tipo, foto';

@Injectable()
export class AuthService {
  private readonly google = new OAuth2Client();

  constructor(private readonly db: DbService) {}

  esDelDominio(email: string) {
    return email.toLowerCase().endsWith('@' + CONFIG.dominio);
  }

  private sesion(u: Usuario) {
    const token = jwt.sign({ sub: u.id }, CONFIG.jwtSecret, { expiresIn: '8h' });
    return { token, usuario: u };
  }

  async conGoogle(credential: string) {
    if (!CONFIG.googleClientId) {
      throw new BadRequestException('El inicio con Google aún no está configurado (falta GOOGLE_CLIENT_ID en server/.env).');
    }
    const ticket = await this.google.verifyIdToken({ idToken: credential, audience: CONFIG.googleClientId }).catch(() => {
      throw new UnauthorizedException('No se pudo verificar tu cuenta de Google. Inténtalo otra vez.');
    });
    const datos = ticket.getPayload();
    const email = (datos?.email || '').toLowerCase();
    if (!email || !datos?.email_verified) throw new UnauthorizedException('Tu cuenta de Google no tiene un correo verificado.');
    if (!this.esDelDominio(email) || (datos.hd || '').toLowerCase() !== CONFIG.dominio) {
      throw new ForbiddenException(`Solo se puede ingresar con una cuenta institucional @${CONFIG.dominio}.`);
    }
    const rolInicial: RolSistema = CONFIG.autoridades.includes(email) ? 'autoridad' : 'solicitante';
    const u = await this.db.uno<Usuario>(
      `INSERT INTO usuarios (email, nombre, foto, rol, ultimo_acceso) VALUES ($1, $2, $3, $4, now())
       ON CONFLICT (email) DO UPDATE SET
         nombre = EXCLUDED.nombre,
         foto = EXCLUDED.foto,
         ultimo_acceso = now(),
         rol = CASE WHEN EXCLUDED.rol = 'autoridad' THEN 'autoridad' ELSE usuarios.rol END
       RETURNING ${COLUMNAS}`,
      [email, datos.name || email.split('@')[0], datos.picture || null, rolInicial],
    );
    return this.sesion(u!);
  }

  async conPassword(emailIn: string, password: string) {
    const email = emailIn.trim().toLowerCase();
    if (!this.esDelDominio(email)) throw new ForbiddenException(`Usa tu correo institucional @${CONFIG.dominio}.`);
    const u = await this.db.uno<Usuario & { password_hash: string | null }>(
      `SELECT ${COLUMNAS}, password_hash FROM usuarios WHERE email = $1`,
      [email],
    );
    if (!u || !u.password_hash || !(await bcrypt.compare(password, u.password_hash))) {
      throw new UnauthorizedException('Correo o contraseña incorrectos. Si tienes cuenta de Google institucional, usa ese botón.');
    }
    await this.db.query('UPDATE usuarios SET ultimo_acceso = now() WHERE id = $1', [u.id]);
    const { password_hash: _omitir, ...usuario } = u;
    return this.sesion(usuario);
  }

  async desdeToken(token: string): Promise<Usuario | undefined> {
    try {
      const datos = jwt.verify(token, CONFIG.jwtSecret) as unknown as { sub: number };
      return await this.db.uno<Usuario>(`SELECT ${COLUMNAS} FROM usuarios WHERE id = $1`, [datos.sub]);
    } catch {
      return undefined;
    }
  }
}

// ---------- Guard de sesión y roles ----------

export const CLAVE_ROLES = 'roles';
export const Roles = (...roles: RolSistema[]) => SetMetadata(CLAVE_ROLES, roles);

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest();
    const cabecera: string = req.headers['authorization'] || '';
    const token = cabecera.startsWith('Bearer ') ? cabecera.slice(7) : '';
    if (!token) throw new UnauthorizedException('Inicia sesión para continuar.');
    const usuario = await this.auth.desdeToken(token);
    if (!usuario) throw new UnauthorizedException('Tu sesión expiró. Vuelve a iniciar sesión.');
    req.usuario = usuario;
    const roles = this.reflector.getAllAndOverride<RolSistema[] | undefined>(CLAVE_ROLES, [ctx.getHandler(), ctx.getClass()]);
    if (roles?.length && !roles.includes(usuario.rol)) {
      throw new ForbiddenException('Solo una autoridad puede realizar esta acción.');
    }
    return true;
  }
}

export const UsuarioActual = createParamDecorator((_: unknown, ctx: ExecutionContext): Usuario => {
  return ctx.switchToHttp().getRequest().usuario;
});

// ---------- Rutas /api/auth ----------

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Get('config')
  config() {
    return { googleClientId: CONFIG.googleClientId, dominio: CONFIG.dominio };
  }

  @Post('google')
  google(@Body() body: { credential?: string }) {
    if (!body?.credential) throw new BadRequestException('Falta la credencial de Google.');
    return this.auth.conGoogle(body.credential);
  }

  @Post('login')
  login(@Body() body: { email?: string; password?: string }) {
    if (!body?.email || !body?.password) throw new BadRequestException('Escribe tu correo y tu contraseña.');
    return this.auth.conPassword(body.email, body.password);
  }

  @Get('me')
  @UseGuards(AuthGuard)
  me(@UsuarioActual() u: Usuario) {
    return u;
  }
}
