import { BadRequestException, Body, Controller, Get, NotFoundException, Param, ParseIntPipe, Patch, UseGuards } from '@nestjs/common';
import { AuthGuard, Roles, Usuario, UsuarioActual } from './auth';
import { ROLES, TIPOS_USUARIO } from './config';
import { DbService } from './db.service';

@Controller('usuarios')
@UseGuards(AuthGuard)
@Roles('autoridad')
export class UsuariosController {
  constructor(private readonly db: DbService) {}

  @Get()
  listar() {
    return this.db.query(
      `SELECT u.id, u.email, u.nombre, u.rol, u.tipo, u.foto, u.creado_en AS "creadoEn", u.ultimo_acceso AS "ultimoAcceso",
              (u.password_hash IS NOT NULL) AS "tieneClave",
              count(r.id)::int AS reservas
         FROM usuarios u LEFT JOIN reservas r ON r.usuario_id = u.id
        GROUP BY u.id
        ORDER BY (u.rol = 'autoridad') DESC, u.nombre`,
    );
  }

  @Patch(':id')
  async actualizar(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: { rol?: string; tipo?: string },
    @UsuarioActual() yo: Usuario,
  ) {
    if (body.rol !== undefined && !(ROLES as readonly string[]).includes(body.rol)) throw new BadRequestException('Rol no válido.');
    if (body.tipo !== undefined && !(TIPOS_USUARIO as readonly string[]).includes(body.tipo)) throw new BadRequestException('Tipo no válido.');
    if (id === yo.id && body.rol && body.rol !== 'autoridad') {
      throw new BadRequestException('No puedes quitarte tus propios permisos de autoridad.');
    }
    const u = await this.db.uno(
      `UPDATE usuarios SET rol = COALESCE($2, rol), tipo = COALESCE($3, tipo) WHERE id = $1
       RETURNING id, email, nombre, rol, tipo, foto`,
      [id, body.rol ?? null, body.tipo ?? null],
    );
    if (!u) throw new NotFoundException('Usuario no encontrado.');
    return u;
  }
}
