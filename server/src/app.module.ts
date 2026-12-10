import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthController, AuthGuard, AuthService } from './auth';
import { CorreoService } from './correo.service';
import { DbService } from './db.service';
import { EquipamientoController, OtrosController } from './equipamiento.controller';
import { ReservasController, ReservasService } from './reservas';
import { TiempoRealGateway } from './tiempo-real.gateway';
import { UsuariosController } from './usuarios.controller';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [AuthController, ReservasController, UsuariosController, EquipamientoController, OtrosController],
  providers: [DbService, AuthService, AuthGuard, CorreoService, ReservasService, TiempoRealGateway],
})
export class AppModule {}
