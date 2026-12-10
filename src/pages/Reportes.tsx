import { Building2, CalendarCheck, Clock, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Encabezado, TituloSeccion } from '../components/ui';
import { api } from '../lib/api';
import { aISO, hoyISO, sumarDias } from '../lib/fechas';

interface Reporte {
  desde: string;
  hasta: string;
  dias: number;
  totales: Record<'total' | 'pendiente' | 'aprobada' | 'rechazada' | 'cancelada', number>;
  espacios: { id: string; corto: string; capacidad: number; reservas: number; horas: number; asistentes: number; ocupacion: number }[];
  tipos: { tipo: string; cantidad: number }[];
  solicitantes: { nombre: string; email: string; cantidad: number }[];
}

const RANGOS = [
  { id: 'mes', texto: 'Este mes' },
  { id: '30', texto: 'Últimos 30 días' },
  { id: 'prox', texto: 'Próximos 30 días' },
] as const;

function rango(id: (typeof RANGOS)[number]['id']): [string, string] {
  const hoy = hoyISO();
  if (id === '30') return [sumarDias(hoy, -29), hoy];
  if (id === 'prox') return [hoy, sumarDias(hoy, 29)];
  const d = new Date();
  return [aISO(new Date(d.getFullYear(), d.getMonth(), 1)), aISO(new Date(d.getFullYear(), d.getMonth() + 1, 0))];
}

function Barra({ etiqueta, valor, max, detalle }: { etiqueta: string; valor: number; max: number; detalle: string }) {
  const pct = max > 0 ? Math.max(2, (valor / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex justify-between text-sm">
        <span className="font-medium text-tinta">{etiqueta}</span>
        <span className="text-slate-500">{detalle}</span>
      </div>
      <div className="h-2.5 rounded-full bg-lasalle-line/60">
        <div className="h-2.5 rounded-full bg-lasalle-blue transition-all duration-500" style={{ width: `${valor ? pct : 0}%` }} />
      </div>
    </div>
  );
}

export default function Reportes({ version, onError }: { version: number; onError: (e: unknown) => void }) {
  const [rangoSel, setRangoSel] = useState<(typeof RANGOS)[number]['id']>('mes');
  const [datos, setDatos] = useState<Reporte | null>(null);

  useEffect(() => {
    const [desde, hasta] = rango(rangoSel);
    api<Reporte>(`/reportes?desde=${desde}&hasta=${hasta}`).then(setDatos).catch(onError);
  }, [rangoSel, version, onError]);

  const t = datos?.totales;
  const horasTotales = datos?.espacios.reduce((s, e) => s + e.horas, 0) ?? 0;
  const asistentes = datos?.espacios.reduce((s, e) => s + e.asistentes, 0) ?? 0;
  const maxTipo = Math.max(1, ...(datos?.tipos.map((x) => x.cantidad) || [1]));
  const maxSol = Math.max(1, ...(datos?.solicitantes.map((x) => x.cantidad) || [1]));

  const kpis = [
    { titulo: 'Eventos aprobados', valor: t?.aprobada ?? '–', icono: CalendarCheck },
    { titulo: 'Horas reservadas', valor: horasTotales.toLocaleString('es-PE'), icono: Clock },
    { titulo: 'Asistentes estimados', valor: asistentes.toLocaleString('es-PE'), icono: Users },
    { titulo: 'Solicitudes recibidas', valor: t?.total ?? '–', icono: Building2 },
  ];

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="Reportes de uso"
        subtitulo={datos ? `Del ${datos.desde.split('-').reverse().join('/')} al ${datos.hasta.split('-').reverse().join('/')} · ${datos.dias} días` : 'Cargando…'}
        accion={
          <div className="flex gap-2">
            {RANGOS.map((r) => (
              <button
                key={r.id}
                onClick={() => setRangoSel(r.id)}
                className={`rounded-full px-4 py-2 text-sm transition ${
                  rangoSel === r.id ? 'bg-lasalle-navy text-white' : 'bg-white text-lasalle-navy ring-1 ring-lasalle-line hover:bg-lasalle-sky'
                }`}
              >
                {r.texto}
              </button>
            ))}
          </div>
        }
      />

      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(({ titulo, valor, icono: Icono }) => (
          <div key={titulo} className="card flex items-center gap-4 p-5">
            <div className="grid h-12 w-12 place-items-center rounded-xl bg-celeste-bg text-lasalle-navy">
              <Icono className="h-6 w-6" />
            </div>
            <div>
              <div className="text-2xl font-bold text-lasalle-navy">{valor}</div>
              <div className="text-xs text-slate-500">{titulo}</div>
            </div>
          </div>
        ))}
      </div>

      <TituloSeccion>Ocupación por espacio</TituloSeccion>
      <div className="card space-y-5 p-6">
        {datos?.espacios.map((e) => (
          <Barra key={e.id} etiqueta={e.corto} valor={e.ocupacion} max={100} detalle={`${e.ocupacion}% · ${e.horas} h · ${e.reservas} eventos`} />
        ))}
        <p className="text-xs text-slate-400">Ocupación = horas aprobadas / horas disponibles (07:00–22:00) en el periodo.</p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <div>
          <TituloSeccion>Por tipo de actividad</TituloSeccion>
          <div className="card space-y-4 p-6">
            {datos?.tipos.length === 0 && <p className="text-sm text-slate-400">Sin datos en este periodo.</p>}
            {datos?.tipos.map((x) => (
              <Barra key={x.tipo} etiqueta={x.tipo} valor={x.cantidad} max={maxTipo} detalle={String(x.cantidad)} />
            ))}
          </div>
        </div>
        <div>
          <TituloSeccion>Quiénes más reservan</TituloSeccion>
          <div className="card space-y-4 p-6">
            {datos?.solicitantes.length === 0 && <p className="text-sm text-slate-400">Sin datos en este periodo.</p>}
            {datos?.solicitantes.map((x) => (
              <Barra key={x.email} etiqueta={x.nombre} valor={x.cantidad} max={maxSol} detalle={`${x.cantidad} solicitudes`} />
            ))}
          </div>
        </div>
      </div>

      <TituloSeccion>Estado de las solicitudes</TituloSeccion>
      <div className="grid gap-3 sm:grid-cols-4">
        {(
          [
            ['Pendientes', t?.pendiente, 'bg-amarillo-bg text-amarillo-text'],
            ['Aprobadas', t?.aprobada, 'bg-verde-bg text-verde-text'],
            ['Rechazadas', t?.rechazada, 'bg-rosa-bg text-rosa-text'],
            ['Canceladas', t?.cancelada, 'bg-slate-100 text-slate-500'],
          ] as const
        ).map(([k, v, c]) => (
          <div key={k} className={`rounded-xl px-5 py-4 ${c}`}>
            <div className="text-2xl font-bold">{v ?? '–'}</div>
            <div className="text-xs">{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
