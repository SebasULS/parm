import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  FilePlus2,
  FileText,
  Mail,
  Printer,
  Search,
  XCircle,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Encabezado, Pastilla } from '../components/ui';
import { ESPACIOS, espacioPorId } from '../data';
import { api } from '../lib/api';
import { exportarSolicitudesExcel } from '../lib/excel';
import { aISO, fechaLarga, hoyISO, sumarDias } from '../lib/fechas';
import type { EstadoReserva, EventoSolicitud, SolicitudDetalle, SolicitudResumen } from '../types';

type Preset = 'hoy' | '7' | '30' | 'mes' | '90' | 'todo' | 'personalizado';
type FiltroEstado = '' | EstadoReserva;

const PRESETS: { id: Preset; texto: string }[] = [
  { id: 'hoy', texto: 'Hoy' },
  { id: '7', texto: '7 días' },
  { id: '30', texto: '30 días' },
  { id: 'mes', texto: 'Este mes' },
  { id: '90', texto: '3 meses' },
  { id: 'todo', texto: 'Todo' },
  { id: 'personalizado', texto: 'Personalizado' },
];

const ESTADOS: { id: FiltroEstado; texto: string; clase: string }[] = [
  { id: '', texto: 'Todas', clase: 'bg-lasalle-navy text-white' },
  { id: 'aprobada', texto: 'Aceptadas', clase: 'bg-verde-bg text-verde-text' },
  { id: 'rechazada', texto: 'Rechazadas', clase: 'bg-rosa-bg text-rosa-text' },
  { id: 'pendiente', texto: 'Pendientes', clase: 'bg-amarillo-bg text-amarillo-text' },
  { id: 'cancelada', texto: 'Canceladas', clase: 'bg-slate-100 text-slate-500' },
];

function rangoDe(p: Preset): [string, string] {
  const hoy = hoyISO();
  switch (p) {
    case 'hoy':
      return [hoy, hoy];
    case '7':
      return [sumarDias(hoy, -6), hoy];
    case '30':
      return [sumarDias(hoy, -29), hoy];
    case '90':
      return [sumarDias(hoy, -89), hoy];
    case 'mes': {
      const d = new Date();
      return [aISO(new Date(d.getFullYear(), d.getMonth(), 1)), aISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
    }
    default:
      return ['2000-01-01', '2100-12-31'];
  }
}

const fechaHoraTexto = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('es-PE', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '—';

const respuesta = (h: number | null) => (h === null ? '—' : h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : `${h} h`);

export default function Solicitudes({ version, onError }: { version: number; onError: (e: unknown) => void }) {
  const [preset, setPreset] = useState<Preset>('30');
  const [desde, setDesde] = useState(sumarDias(hoyISO(), -29));
  const [hasta, setHasta] = useState(hoyISO());
  const [segun, setSegun] = useState<'solicitud' | 'evento'>('solicitud');
  const [estado, setEstado] = useState<FiltroEstado>('');
  const [espacio, setEspacio] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [q, setQ] = useState('');
  const [lista, setLista] = useState<SolicitudResumen[] | null>(null);
  const [abierta, setAbierta] = useState<string | null>(null);
  const [exportando, setExportando] = useState(false);

  // La búsqueda espera a que termines de escribir
  useEffect(() => {
    const t = window.setTimeout(() => setQ(busqueda), 350);
    return () => window.clearTimeout(t);
  }, [busqueda]);

  const elegirPreset = (p: Preset) => {
    setPreset(p);
    if (p !== 'personalizado') {
      const [d, h] = rangoDe(p);
      setDesde(d);
      setHasta(h);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams({ desde, hasta, segun });
    if (estado) params.set('estado', estado);
    if (espacio) params.set('espacio', espacio);
    if (q.trim()) params.set('q', q.trim());
    api<SolicitudResumen[]>(`/solicitudes?${params}`).then(setLista).catch(onError);
  }, [desde, hasta, segun, estado, espacio, q, version, onError]);

  const conteo = useMemo(() => {
    const c = { total: 0, aprobada: 0, rechazada: 0, pendiente: 0, cancelada: 0 };
    for (const s of lista || []) {
      c.total++;
      c[s.estado]++;
    }
    return c;
  }, [lista]);

  const exportarExcel = async () => {
    if (!lista?.length) return;
    setExportando(true);
    try {
      await exportarSolicitudesExcel(lista, { desde, hasta, segun, estado, espacio, busqueda: q });
    } catch (e) {
      onError(e);
    } finally {
      setExportando(false);
    }
  };

  if (abierta) return <ReporteIndividual id={abierta} version={version} onVolver={() => setAbierta(null)} onError={onError} />;

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="Reportes por solicitud"
        subtitulo="Cada solicitud queda guardada con su historial completo. Filtra por fecha y estado, y abre su reporte individual."
        accion={
          <button className="btn-navy" onClick={exportarExcel} disabled={!lista?.length || exportando}>
            <FileSpreadsheet className="h-4 w-4" /> {exportando ? 'Generando…' : 'Exportar a Excel'}
          </button>
        }
      />

      {/* Filtros */}
      <div className="card mt-6 space-y-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mr-1 text-xs font-medium uppercase tracking-wide text-slate-500">Periodo</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              onClick={() => elegirPreset(p.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs transition ${
                preset === p.id ? 'bg-lasalle-navy text-white' : 'bg-lasalle-sky/60 text-lasalle-navy hover:bg-lasalle-sky'
              }`}
            >
              {p.texto}
            </button>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label className="label">Según</label>
            <select className="input" value={segun} onChange={(e) => setSegun(e.target.value as 'solicitud' | 'evento')}>
              <option value="solicitud">Fecha de la solicitud</option>
              <option value="evento">Fecha del evento</option>
            </select>
          </div>
          <div>
            <label className="label">Desde</label>
            <input
              type="date"
              className="input"
              value={preset === 'todo' ? '' : desde}
              onChange={(e) => {
                setPreset('personalizado');
                setDesde(e.target.value || '2000-01-01');
              }}
            />
          </div>
          <div>
            <label className="label">Hasta</label>
            <input
              type="date"
              className="input"
              value={preset === 'todo' ? '' : hasta}
              onChange={(e) => {
                setPreset('personalizado');
                setHasta(e.target.value || '2100-12-31');
              }}
            />
          </div>
          <div>
            <label className="label">Espacio</label>
            <select className="input" value={espacio} onChange={(e) => setEspacio(e.target.value)}>
              <option value="">Todos</option>
              {ESPACIOS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.corto}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Buscar</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input className="input pl-9" placeholder="Código, actividad o persona" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2 border-t border-lasalle-line pt-4">
          {ESTADOS.map((e) => {
            const n = e.id ? conteo[e.id] : conteo.total;
            const activo = estado === e.id;
            return (
              <button
                key={e.texto}
                onClick={() => setEstado(e.id)}
                className={`flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-medium transition ${
                  activo ? `${e.clase} ring-2 ring-lasalle-navy/30` : 'bg-white text-slate-600 ring-1 ring-lasalle-line hover:bg-fondo'
                }`}
              >
                {e.texto}
                {(activo || !estado) && <span className="rounded-full bg-black/10 px-1.5">{n}</span>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Lista */}
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[860px] text-sm">
          <thead>
            <tr className="border-b border-lasalle-line text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3 font-medium">Código</th>
              <th className="px-3 py-3 font-medium">Actividad</th>
              <th className="px-3 py-3 font-medium">Evento</th>
              <th className="px-3 py-3 font-medium">Solicitante</th>
              <th className="px-3 py-3 font-medium">Enviada</th>
              <th className="px-3 py-3 font-medium">Respuesta</th>
              <th className="px-5 py-3 font-medium">Estado</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lasalle-line">
            {lista === null && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-400">
                  Cargando…
                </td>
              </tr>
            )}
            {lista?.length === 0 && (
              <tr>
                <td colSpan={7} className="px-5 py-10 text-center text-slate-500">
                  No hay solicitudes con esos filtros.
                </td>
              </tr>
            )}
            {lista?.map((s) => (
              <tr key={s.id} onClick={() => setAbierta(s.id)} className="cursor-pointer transition hover:bg-lasalle-sky/40">
                <td className="px-5 py-3 font-medium text-lasalle-blue">{s.codigo}</td>
                <td className="max-w-[240px] px-3 py-3">
                  <div className="truncate font-medium text-lasalle-navy">{s.titulo}</div>
                  <div className="text-xs text-slate-500">
                    {s.tipo} · {espacioPorId(s.espacioId).corto}
                  </div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">
                  {s.fecha.split('-').reverse().join('/')}
                  <br />
                  {s.inicio}–{s.fin}
                </td>
                <td className="max-w-[200px] px-3 py-3">
                  <div className="truncate text-sm">{s.solicitante}</div>
                  <div className="truncate text-xs text-slate-500">{s.solicitanteEmail}</div>
                </td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">{fechaHoraTexto(s.creadoEn)}</td>
                <td className="whitespace-nowrap px-3 py-3 text-xs text-slate-600">{respuesta(s.horasRespuesta)}</td>
                <td className="px-5 py-3">
                  <Pastilla estado={s.estado} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Reporte individual
// ---------------------------------------------------------------------------

const ICONO_EVENTO: Record<EventoSolicitud['tipo'], { icono: typeof Clock; color: string; texto: string }> = {
  creada: { icono: FilePlus2, color: 'bg-lasalle-blue text-white', texto: 'Solicitud enviada' },
  aprobada: { icono: CheckCircle2, color: 'bg-verde-text text-white', texto: 'Solicitud aprobada' },
  rechazada: { icono: XCircle, color: 'bg-rosa-text text-white', texto: 'Solicitud rechazada' },
  cancelada: { icono: Ban, color: 'bg-slate-500 text-white', texto: 'Reserva cancelada' },
  correo: { icono: Mail, color: 'bg-lasalle-sky text-lasalle-navy', texto: 'Correo enviado' },
  recordatorio: { icono: Clock, color: 'bg-amber-100 text-amber-800', texto: 'Recordatorio enviado' },
};

function Dato({ k, v }: { k: string; v: ReactNode }) {
  return (
    <div className="flex gap-4 border-b border-lasalle-line/70 py-2.5 text-sm last:border-0">
      <span className="w-36 shrink-0 text-slate-500">{k}</span>
      <span className="min-w-0 flex-1 text-tinta">{v}</span>
    </div>
  );
}

function ReporteIndividual({
  id,
  version,
  onVolver,
  onError,
}: {
  id: string;
  version: number;
  onVolver: () => void;
  onError: (e: unknown) => void;
}) {
  const [s, setS] = useState<SolicitudDetalle | null>(null);

  useEffect(() => {
    api<SolicitudDetalle>(`/solicitudes/${id}`).then(setS).catch(onError);
  }, [id, version, onError]);

  if (!s) return <div className="card p-10 text-center text-sm text-slate-400">Cargando reporte…</div>;

  const decidida = s.estado === 'aprobada' || s.estado === 'rechazada';

  return (
    <div className="animar-entrada">
      <div className="no-imprimir mb-5 flex flex-wrap items-center justify-between gap-3">
        <button className="btn-ghost" onClick={onVolver}>
          <ArrowLeft className="h-4 w-4" /> Volver a la lista
        </button>
        <button className="btn-navy" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Imprimir / Guardar PDF
        </button>
      </div>

      <div id="reporte-imprimible" className="card overflow-hidden">
        {/* Cabecera */}
        <div className="flex flex-wrap items-start justify-between gap-4 bg-lasalle-navy px-7 py-6 text-white">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-[0.2em] text-sky-300">
              <FileText className="h-4 w-4" /> Reporte de solicitud
            </div>
            <div className="mt-1 text-2xl font-bold">{s.codigo}</div>
            <div className="mt-1 text-sm text-white/80">{s.titulo}</div>
          </div>
          <div className="text-right">
            <Pastilla estado={s.estado} />
            <div className="mt-2 text-[11px] text-white/60">Generado el {fechaHoraTexto(new Date().toISOString())}</div>
          </div>
        </div>

        <div className="grid gap-8 p-7 lg:grid-cols-2">
          <section>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-lasalle-navy">Evento</h3>
            <Dato k="Actividad" v={`${s.titulo} (${s.tipo})`} />
            <Dato k="Espacio" v={s.espacioNombre} />
            <Dato k="Fecha" v={fechaLarga(s.fecha)} />
            <Dato k="Horario" v={`${s.inicio} – ${s.fin}`} />
            <Dato k="Aforo estimado" v={`${s.aforo} de ${s.capacidad} personas`} />
            <Dato k="Equipamiento" v={s.equipamiento.length ? s.equipamiento.join(', ') : 'Ninguno'} />
          </section>

          <section>
            <h3 className="mb-2 text-sm font-bold uppercase tracking-wide text-lasalle-navy">Solicitante y decisión</h3>
            <Dato
              k="Solicitante"
              v={
                <>
                  {s.solicitante} · {s.rol}
                  <br />
                  <span className="text-xs text-slate-500">{s.solicitanteEmail}</span>
                </>
              }
            />
            <Dato k="Enviada" v={fechaHoraTexto(s.creadoEn)} />
            <Dato
              k="Revisada por"
              v={
                s.revisor ? (
                  <>
                    {s.revisor}
                    <br />
                    <span className="text-xs text-slate-500">{s.revisorEmail}</span>
                  </>
                ) : (
                  'Aún sin revisar'
                )
              }
            />
            <Dato k="Fecha de decisión" v={fechaHoraTexto(s.revisadoEn)} />
            <Dato k="Tiempo de respuesta" v={decidida ? respuesta(s.horasRespuesta) : '—'} />
            {s.motivo && <Dato k="Motivo" v={s.motivo} />}
          </section>
        </div>

        <section className="border-t border-lasalle-line px-7 py-6">
          <h3 className="mb-4 text-sm font-bold uppercase tracking-wide text-lasalle-navy">Historial</h3>
          {s.eventos.length === 0 && <p className="text-sm text-slate-400">Sin movimientos registrados.</p>}
          <ol className="relative space-y-4 border-l-2 border-lasalle-line pl-6">
            {s.eventos.map((ev) => {
              const cfg = ICONO_EVENTO[ev.tipo];
              const Icono = cfg.icono;
              return (
                <li key={ev.id} className="relative">
                  <span className={`absolute -left-[37px] grid h-6 w-6 place-items-center rounded-full ring-4 ring-white ${cfg.color}`}>
                    <Icono className="h-3.5 w-3.5" />
                  </span>
                  <div className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-sm font-medium text-lasalle-navy">{cfg.texto}</span>
                    <span className="text-xs text-slate-500">{fechaHoraTexto(ev.creadoEn)}</span>
                    {ev.usuario && <span className="text-xs text-slate-500">· {ev.usuario}</span>}
                  </div>
                  {ev.detalle && <div className="mt-0.5 text-xs text-slate-600">{ev.detalle}</div>}
                </li>
              );
            })}
          </ol>
        </section>

        <div className="border-t border-lasalle-line bg-fondo px-7 py-4 text-[11px] text-slate-400">
          Universidad La Salle · Reserva de Espacios · Documento generado por el sistema. Datos tratados según la Ley N° 29733.
        </div>
      </div>
    </div>
  );
}
