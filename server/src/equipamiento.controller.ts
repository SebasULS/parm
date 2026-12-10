import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  ParseIntPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard, Roles } from './auth';
import { CONFIG } from './config';
import { DbService } from './db.service';
import { TiempoRealGateway } from './tiempo-real.gateway';

const COLUMNAS = `id, espacio_id AS "espacioId", nombre`;

/** Catálogo de equipamiento por espacio. Todos lo ven; solo la autoridad lo cambia. */
@Controller('equipamiento')
@UseGuards(AuthGuard)
export class EquipamientoController {
  constructor(
    private readonly db: DbService,
    private readonly tiempoReal: TiempoRealGateway,
  ) {}

  @Get()
  listar() {
    return this.db.query(`SELECT ${COLUMNAS} FROM equipos ORDER BY espacio_id, id`);
  }

  @Post()
  @Roles('autoridad')
  async agregar(@Body() body: { espacioId?: string; nombre?: string }) {
    const nombre = String(body?.nombre || '').replace(/\s+/g, ' ').trim();
    if (!nombre || nombre.length > 60) throw new BadRequestException('Escribe un nombre de hasta 60 caracteres.');
    const espacio = await this.db.uno('SELECT 1 FROM espacios WHERE id = $1', [body?.espacioId]);
    if (!espacio) throw new BadRequestException('Espacio no válido.');
    const repetido = await this.db.uno('SELECT 1 FROM equipos WHERE espacio_id = $1 AND lower(nombre) = lower($2)', [body.espacioId, nombre]);
    if (repetido) throw new ConflictException(`«${nombre}» ya está en este espacio.`);
    const nuevo = await this.db.uno(`INSERT INTO equipos (espacio_id, nombre) VALUES ($1, $2) RETURNING ${COLUMNAS}`, [body.espacioId, nombre]);
    this.tiempoReal.avisarEquipamiento();
    return nuevo;
  }

  @Delete(':id')
  @Roles('autoridad')
  async quitar(@Param('id', ParseIntPipe) id: number) {
    // Las reservas guardan el nombre del equipo como texto: su historial no se pierde.
    const borrado = await this.db.uno(`DELETE FROM equipos WHERE id = $1 RETURNING ${COLUMNAS}`, [id]);
    if (!borrado) throw new NotFoundException('Ese equipo ya no existe.');
    this.tiempoReal.avisarEquipamiento();
    return borrado;
  }
}

/** Enlaces del apartado "Otros" del menú (solo autoridad). */
@Controller('otros')
@UseGuards(AuthGuard)
@Roles('autoridad')
export class OtrosController {
  @Get('enlaces')
  enlaces() {
    return { asistenciaUrl: CONFIG.asistenciaUrl, paginaUrl: CONFIG.frontUrl };
  }
}
