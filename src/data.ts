import type { Espacio, EspacioId, Reserva } from './types';
import { hoyISO, sumarDias } from './lib/fechas';

export const ESPACIOS: Espacio[] = [
  {
    id: 'ludolfo',
    nombre: 'Auditorio Hno. Ludolfo Ojeda y Ojeda',
    corto: 'Auditorio Ludolfo',
    capacidad: 70,
    tipo: 'auditorio',
    descripcion: 'Auditorio de formato medio, ideal para charlas, ponencias y talleres.',
    usos: ['Charlas', 'Ponencias', 'Talleres'],
  },
  {
    id: 'benito',
    nombre: 'Auditorio Hno. Benito Campos del Río',
    corto: 'Auditorio Benito',
    capacidad: 100,
    tipo: 'auditorio',
    descripcion: 'El auditorio principal: conferencias, ceremonias, hackatones y eventos mayores.',
    usos: ['Conferencias', 'Ceremonias', 'Hackatones', 'Eventos mayores'],
  },
  {
    id: 'area-verde',
    nombre: 'Área Verde de la Universidad',
    corto: 'Área Verde',
    capacidad: 300,
    tipo: 'exterior',
    descripcion: 'Espacio abierto para ferias, activaciones y eventos estudiantiles.',
    usos: ['Ferias', 'Activaciones', 'Eventos estudiantiles'],
  },
];

export const TIPOS_EVENTO = [
  'Charla',
  'Ponencia',
  'Taller',
  'Conferencia',
  'Ceremonia',
  'Hackatón',
  'Feria',
  'Activación',
  'Evento estudiantil',
  'Otro',
];

export function espacioPorId(id: EspacioId): Espacio {
  return ESPACIOS.find((e) => e.id === id)!;
}

let contador = 0;
export const nuevoId = () => `R-${Date.now().toString(36)}-${(contador++).toString(36)}`;

export function reservasIniciales(): Reserva[] {
  const hoy = hoyISO();
  const man = sumarDias(hoy, 1);
  const pas = sumarDias(hoy, 2);
  const base: Omit<Reserva, 'id'>[] = [
    { espacioId: 'ludolfo', titulo: 'Taller de Git y GitHub', solicitante: 'Escuela de Ing. de Software', rol: 'Docente', fecha: hoy, inicio: '08:00', fin: '10:00', aforo: 40, tipo: 'Taller', equipamiento: ['Proyector'], estado: 'aprobada' },
    { espacioId: 'ludolfo', titulo: 'Ponencia de investigación', solicitante: 'Vicerrectorado de Investigación', rol: 'Administrativo', fecha: hoy, inicio: '11:00', fin: '13:00', aforo: 60, tipo: 'Ponencia', equipamiento: ['Proyector', 'Micrófono'], estado: 'pendiente' },
    { espacioId: 'ludolfo', titulo: 'Charla de bienestar', solicitante: 'Oficina de Bienestar', rol: 'Administrativo', fecha: hoy, inicio: '16:00', fin: '17:30', aforo: 50, tipo: 'Charla', equipamiento: ['Sistema de sonido'], estado: 'aprobada' },
    { espacioId: 'benito', titulo: 'Conferencia: IA en la industria', solicitante: 'Facultad de Ingeniería', rol: 'Docente', fecha: hoy, inicio: '09:00', fin: '11:00', aforo: 95, tipo: 'Conferencia', equipamiento: ['Proyector', 'Micrófonos (2)'], estado: 'aprobada' },
    { espacioId: 'benito', titulo: 'Hackatón La Salle · Kick-off', solicitante: 'Centro de Estudiantes', rol: 'Alumno', fecha: hoy, inicio: '15:00', fin: '18:00', aforo: 80, tipo: 'Hackatón', equipamiento: ['Proyector', 'Transmisión en vivo'], estado: 'aprobada' },
    { espacioId: 'area-verde', titulo: 'Feria de emprendimiento Parmenia', solicitante: 'Incubadora Parmenia', rol: 'Administrativo', fecha: hoy, inicio: '10:00', fin: '14:00', aforo: 180, tipo: 'Feria', equipamiento: ['Toldos', 'Mesas'], estado: 'aprobada' },
    { espacioId: 'area-verde', titulo: 'Activación cultural', solicitante: 'Centro de Estudiantes', rol: 'Alumno', fecha: hoy, inicio: '17:00', fin: '19:00', aforo: 120, tipo: 'Activación', equipamiento: ['Sonido portátil'], estado: 'pendiente' },
    { espacioId: 'ludolfo', titulo: 'Taller de Figma', solicitante: 'Club de Diseño UX', rol: 'Alumno', fecha: man, inicio: '09:00', fin: '11:00', aforo: 35, tipo: 'Taller', equipamiento: ['Proyector'], estado: 'aprobada' },
    { espacioId: 'ludolfo', titulo: 'Workshop de UX Writing', solicitante: 'Escuela de Ing. de Software', rol: 'Docente', fecha: man, inicio: '10:00', fin: '11:30', aforo: 30, tipo: 'Taller', equipamiento: ['Proyector'], estado: 'pendiente' },
    { espacioId: 'benito', titulo: 'Ceremonia de reconocimiento', solicitante: 'Secretaría Académica', rol: 'Administrativo', fecha: man, inicio: '10:00', fin: '12:00', aforo: 100, tipo: 'Ceremonia', equipamiento: ['Micrófonos (2)', 'Iluminación escénica'], estado: 'pendiente' },
    { espacioId: 'area-verde', titulo: 'Feria gastronómica', solicitante: 'Centro de Estudiantes', rol: 'Alumno', fecha: man, inicio: '12:00', fin: '15:00', aforo: 200, tipo: 'Feria', equipamiento: ['Toldos', 'Mesas', 'Punto eléctrico'], estado: 'pendiente' },
    { espacioId: 'benito', titulo: 'Seminario de ciberseguridad', solicitante: 'Área de TI', rol: 'Administrativo', fecha: pas, inicio: '14:00', fin: '17:00', aforo: 90, tipo: 'Conferencia', equipamiento: ['Proyector'], estado: 'aprobada' },
  ];
  return base.map((r) => ({ ...r, id: nuevoId() }));
}
