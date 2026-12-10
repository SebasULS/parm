import type { Espacio, Reserva } from '../types';
import { aMinutos, fechaHora, hoyISO } from './fechas';

/** Reglas de negocio propuestas (ver README). */
export const REGLAS = {
  aperturaMin: 7 * 60, // 07:00
  cierreMin: 22 * 60, // 22:00
  anticipacionHoras: 24,
  duracionMinMin: 30,
  duracionMaxHoras: 8,
};

export function seCruzan(a: Pick<Reserva, 'espacioId' | 'fecha' | 'inicio' | 'fin'>, b: Reserva): boolean {
  if (a.espacioId !== b.espacioId || a.fecha !== b.fecha) return false;
  return aMinutos(a.inicio) < aMinutos(b.fin) && aMinutos(b.inicio) < aMinutos(a.fin);
}

export function cruces(
  nueva: Pick<Reserva, 'espacioId' | 'fecha' | 'inicio' | 'fin'> & { id?: string },
  reservas: Reserva[],
) {
  const activas = reservas.filter((r) => r.id !== nueva.id && (r.estado === 'aprobada' || r.estado === 'pendiente') && seCruzan(nueva, r));
  return {
    conAprobadas: activas.filter((r) => r.estado === 'aprobada'),
    conPendientes: activas.filter((r) => r.estado === 'pendiente'),
  };
}

export interface BorradorReserva {
  espacioId: Reserva['espacioId'];
  titulo: string;
  fecha: string;
  inicio: string;
  fin: string;
  aforo: number;
}

export function validar(b: BorradorReserva, espacio: Espacio, reservas: Reserva[]): string[] {
  const errores: string[] = [];
  if (!b.titulo.trim()) errores.push('Escribe un nombre para el evento.');
  if (!b.fecha || !b.inicio || !b.fin) {
    errores.push('Completa la fecha y el horario.');
    return errores;
  }
  const ini = aMinutos(b.inicio);
  const fin = aMinutos(b.fin);
  if (fin <= ini) errores.push('La hora de fin debe ser posterior a la de inicio.');
  if (ini < REGLAS.aperturaMin || fin > REGLAS.cierreMin) errores.push('El horario debe estar entre 07:00 y 22:00.');
  if (fin - ini < REGLAS.duracionMinMin && fin > ini) errores.push('La reserva mínima es de 30 minutos.');
  if (fin - ini > REGLAS.duracionMaxHoras * 60) errores.push('La reserva máxima es de 8 horas por solicitud.');
  if (b.fecha < hoyISO()) errores.push('No puedes reservar en una fecha pasada.');
  else {
    const horas = (fechaHora(b.fecha, b.inicio).getTime() - Date.now()) / 36e5;
    if (horas < REGLAS.anticipacionHoras) errores.push('Se requiere al menos 24 horas de anticipación.');
  }
  if (b.aforo < 1) errores.push('Indica el aforo estimado.');
  if (b.aforo > espacio.capacidad) errores.push(`El aforo supera la capacidad del espacio (${espacio.capacidad}).`);
  if (cruces(b, reservas).conAprobadas.length) errores.push('El horario se cruza con una reserva ya aprobada.');
  return errores;
}

export function ocupadoAhora(espacioId: Reserva['espacioId'], reservas: Reserva[]): Reserva | undefined {
  const ahora = new Date();
  const min = ahora.getHours() * 60 + ahora.getMinutes();
  const hoy = hoyISO();
  return reservas.find(
    (r) =>
      r.espacioId === espacioId &&
      r.estado === 'aprobada' &&
      r.fecha === hoy &&
      aMinutos(r.inicio) <= min &&
      min < aMinutos(r.fin),
  );
}

export function porHora(a: Reserva, b: Reserva) {
  return a.fecha.localeCompare(b.fecha) || a.inicio.localeCompare(b.inicio);
}
