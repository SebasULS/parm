import type { EstadoReserva, SolicitudResumen } from '../types';
import { espacioPorId } from '../data';

// Colores de La Salle (los mismos de tailwind.config.js), en formato ARGB para Excel
const C = {
  navy: 'FF1B4A6B',
  navy2: 'FF143A55',
  blue: 'FF0A8FD8',
  sky: 'FFE3F2FD',
  line: 'FFDDE6EE',
  tinta: 'FF1E3A52',
  blanco: 'FFFFFFFF',
  gris: 'FF64748B',
};

// Igual que las pastillas de estado de la app
const ESTADO: Record<EstadoReserva, { texto: string; fondo: string; letra: string }> = {
  aprobada: { texto: 'Aprobada', fondo: 'FFC8F7A6', letra: 'FF2E7D32' },
  pendiente: { texto: 'Pendiente', fondo: 'FFFDE9A8', letra: 'FF8A5A00' },
  rechazada: { texto: 'Rechazada', fondo: 'FFF8B4B4', letra: 'FFB03A2E' },
  cancelada: { texto: 'Cancelada', fondo: 'FFF1F5F9', letra: 'FF64748B' },
};

const COLUMNAS: { titulo: string; ancho: number }[] = [
  { titulo: 'Código', ancho: 12 },
  { titulo: 'Estado', ancho: 13 },
  { titulo: 'Actividad', ancho: 34 },
  { titulo: 'Tipo', ancho: 16 },
  { titulo: 'Espacio', ancho: 18 },
  { titulo: 'Fecha evento', ancho: 13 },
  { titulo: 'Inicio', ancho: 8 },
  { titulo: 'Fin', ancho: 8 },
  { titulo: 'Aforo', ancho: 8 },
  { titulo: 'Solicitante', ancho: 26 },
  { titulo: 'Correo', ancho: 32 },
  { titulo: 'Rol', ancho: 14 },
  { titulo: 'Enviada', ancho: 17 },
  { titulo: 'Revisada', ancho: 17 },
  { titulo: 'Revisor', ancho: 24 },
  { titulo: 'Respuesta', ancho: 11 },
  { titulo: 'Motivo', ancho: 40 },
];

/** Excel guarda las fechas sin zona horaria: se pasa la hora local tal cual se ve en la app. */
function fechaHoraLocal(iso: string | null): Date | null {
  if (!iso) return null;
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000);
}

function soloFecha(ymd: string): Date {
  const [a, m, d] = ymd.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

const dmy = (ymd: string) => ymd.split('-').reverse().join('/');

export interface FiltrosExcel {
  desde: string;
  hasta: string;
  segun: 'solicitud' | 'evento';
  estado: string;
  espacio: string;
  busqueda: string;
}

export async function exportarSolicitudesExcel(lista: SolicitudResumen[], f: FiltrosExcel) {
  const { default: ExcelJS } = await import('exceljs');
  const libro = new ExcelJS.Workbook();
  libro.creator = 'Reserva de Espacios · Universidad La Salle';
  libro.created = new Date();

  const hoja = libro.addWorksheet('Solicitudes', {
    views: [{ state: 'frozen', ySplit: 6, showGridLines: false }],
    pageSetup: { orientation: 'landscape', fitToPage: true, fitToWidth: 1, fitToHeight: 0, paperSize: 9 },
  });
  hoja.columns = COLUMNAS.map((c) => ({ width: c.ancho }));
  const nCol = COLUMNAS.length;
  const relleno = (argb: string) => ({ type: 'pattern' as const, pattern: 'solid' as const, fgColor: { argb } });

  // 1) Título
  hoja.mergeCells(1, 1, 1, nCol);
  const titulo = hoja.getCell(1, 1);
  titulo.value = 'Universidad La Salle · Reporte de solicitudes de espacios';
  titulo.font = { name: 'Calibri', size: 16, bold: true, color: { argb: C.blanco } };
  titulo.fill = relleno(C.navy);
  titulo.alignment = { vertical: 'middle', indent: 1 };
  hoja.getRow(1).height = 34;

  // 2) Periodo y filtros
  const todo = f.desde <= '2000-01-01' && f.hasta >= '2100-12-31';
  const partes = [
    todo ? 'Periodo: todo' : `Periodo: ${dmy(f.desde)} al ${dmy(f.hasta)}`,
    `Según fecha ${f.segun === 'evento' ? 'del evento' : 'de la solicitud'}`,
    f.estado ? `Estado: ${ESTADO[f.estado as EstadoReserva]?.texto ?? f.estado}` : 'Todos los estados',
    f.espacio ? `Espacio: ${espacioPorId(f.espacio as never).corto}` : 'Todos los espacios',
    f.busqueda.trim() ? `Búsqueda: “${f.busqueda.trim()}”` : '',
    `Generado: ${new Date().toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' })}`,
  ].filter(Boolean);
  hoja.mergeCells(2, 1, 2, nCol);
  const sub = hoja.getCell(2, 1);
  sub.value = partes.join('   ·   ');
  sub.font = { name: 'Calibri', size: 10, color: { argb: C.navy } };
  sub.fill = relleno(C.sky);
  sub.alignment = { vertical: 'middle', indent: 1 };
  hoja.getRow(2).height = 22;

  // 3) Línea de acento
  hoja.getRow(3).height = 4;
  for (let c = 1; c <= nCol; c++) hoja.getCell(3, c).fill = relleno(C.blue);

  // 4) Resumen por estado
  const conteo: Record<EstadoReserva, number> = { aprobada: 0, pendiente: 0, rechazada: 0, cancelada: 0 };
  for (const s of lista) conteo[s.estado]++;
  const fila4 = hoja.getRow(4);
  fila4.height = 24;
  const total = hoja.getCell(4, 1);
  hoja.mergeCells(4, 1, 4, 2);
  total.value = `Total: ${lista.length}`;
  total.font = { name: 'Calibri', bold: true, color: { argb: C.blanco } };
  total.fill = relleno(C.navy2);
  total.alignment = { vertical: 'middle', horizontal: 'center' };
  (Object.keys(ESTADO) as EstadoReserva[]).forEach((e, i) => {
    const celda = hoja.getCell(4, 3 + i);
    celda.value = `${ESTADO[e].texto}s: ${conteo[e]}`;
    celda.font = { name: 'Calibri', bold: true, color: { argb: ESTADO[e].letra } };
    celda.fill = relleno(ESTADO[e].fondo);
    celda.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // 6) Encabezados de la tabla (la fila 5 queda como separación)
  const cab = hoja.getRow(6);
  cab.values = COLUMNAS.map((c) => c.titulo);
  cab.height = 26;
  cab.eachCell((celda) => {
    celda.font = { name: 'Calibri', bold: true, color: { argb: C.blanco } };
    celda.fill = relleno(C.navy);
    celda.alignment = { vertical: 'middle', horizontal: 'center', wrapText: true };
    celda.border = { bottom: { style: 'medium', color: { argb: C.blue } } };
  });

  // 7) Datos
  lista.forEach((s, i) => {
    const fila = hoja.addRow([
      s.codigo,
      ESTADO[s.estado].texto,
      s.titulo,
      s.tipo,
      espacioPorId(s.espacioId).corto,
      soloFecha(s.fecha),
      s.inicio,
      s.fin,
      s.aforo,
      s.solicitante,
      s.solicitanteEmail,
      s.rol,
      fechaHoraLocal(s.creadoEn),
      fechaHoraLocal(s.revisadoEn),
      s.revisor || '',
      s.horasRespuesta,
      s.motivo || '',
    ]);
    const zebra = i % 2 === 1;
    fila.eachCell({ includeEmpty: true }, (celda, col) => {
      celda.font = { name: 'Calibri', size: 10, color: { argb: C.tinta } };
      celda.alignment = { vertical: 'middle', wrapText: col === 3 || col === 17 };
      celda.border = { bottom: { style: 'thin', color: { argb: C.line } } };
      if (zebra) celda.fill = relleno('FFF5F8FB');
    });
    fila.getCell(1).font = { name: 'Calibri', size: 10, bold: true, color: { argb: C.blue } };
    const est = fila.getCell(2);
    est.font = { name: 'Calibri', size: 10, bold: true, color: { argb: ESTADO[s.estado].letra } };
    est.fill = relleno(ESTADO[s.estado].fondo);
    est.alignment = { vertical: 'middle', horizontal: 'center' };
    fila.getCell(6).numFmt = 'dd/mm/yyyy';
    fila.getCell(13).numFmt = 'dd/mm/yyyy hh:mm';
    fila.getCell(14).numFmt = 'dd/mm/yyyy hh:mm';
    fila.getCell(16).numFmt = '0.0 "h"';
    for (const c of [6, 7, 8, 9, 16]) fila.getCell(c).alignment = { vertical: 'middle', horizontal: 'center' };
  });

  if (lista.length) {
    hoja.autoFilter = { from: { row: 6, column: 1 }, to: { row: 6 + lista.length, column: nCol } };
  }

  // Pie
  const pie = hoja.getCell(hoja.rowCount + 2, 1);
  pie.value = 'Documento generado por el sistema de Reserva de Espacios. Datos tratados según la Ley N° 29733.';
  pie.font = { name: 'Calibri', size: 9, italic: true, color: { argb: C.gris } };

  const buffer = await libro.xlsx.writeBuffer();
  const url = URL.createObjectURL(new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = todo ? 'solicitudes_todas.xlsx' : `solicitudes_${f.desde}_${f.hasta}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
