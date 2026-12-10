export type EspacioId = 'ludolfo' | 'benito' | 'area-verde';

export interface Espacio {
  id: EspacioId;
  nombre: string;
  corto: string;
  capacidad: number;
  tipo: 'auditorio' | 'exterior';
  descripcion: string;
  usos: string[];
}

/** Equipo que se puede pedir en un espacio (catálogo en la base de datos) */
export interface Equipo {
  id: number;
  espacioId: EspacioId;
  nombre: string;
}

export type EstadoReserva = 'aprobada' | 'pendiente' | 'rechazada' | 'cancelada';
export type Rol = 'Alumno' | 'Docente' | 'Administrativo';

export interface Reserva {
  id: string;
  codigo?: string;
  espacioId: EspacioId;
  titulo: string;
  solicitante: string;
  solicitanteEmail?: string;
  usuarioId?: number;
  rol: Rol;
  fecha: string; // YYYY-MM-DD
  inicio: string; // HH:MM
  fin: string; // HH:MM
  aforo: number;
  tipo: string;
  equipamiento: string[];
  estado: EstadoReserva;
  motivo?: string | null;
}

/** Lo que el formulario envía a la API */
export type NuevaReserva = Pick<Reserva, 'espacioId' | 'titulo' | 'rol' | 'fecha' | 'inicio' | 'fin' | 'aforo' | 'tipo' | 'equipamiento'>;

export type RolSistema = 'solicitante' | 'autoridad';

export interface Usuario {
  id: number;
  email: string;
  nombre: string;
  rol: RolSistema;
  tipo: Rol;
  foto: string | null;
}

export type Pagina =
  | 'inicio'
  | 'disponibilidad'
  | 'solicitar'
  | 'mis-reservas'
  | 'solicitudes'
  | 'admin'
  | 'usuarios'
  | 'reportes'
  | 'equipamiento'
  | 'qr';

/** Solicitud que otra persona está llenando en este momento (llega por WebSocket) */
export interface Borrador {
  socketId: string;
  usuarioId: number;
  nombre: string;
  espacioId: EspacioId;
  fecha: string;
  inicio: string;
  fin: string;
}

/** Reporte individual de una solicitud */
export interface EventoSolicitud {
  id: number;
  tipo: 'creada' | 'aprobada' | 'rechazada' | 'cancelada' | 'correo' | 'recordatorio';
  detalle: string | null;
  creadoEn: string;
  usuario: string | null;
}

export interface SolicitudResumen extends Reserva {
  creadoEn: string;
  revisadoEn: string | null;
  revisor: string | null;
  horasRespuesta: number | null;
}

export interface SolicitudDetalle extends SolicitudResumen {
  espacioNombre: string;
  capacidad: number;
  revisorEmail: string | null;
  eventos: EventoSolicitud[];
}
