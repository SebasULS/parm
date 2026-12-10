import { ChevronLeft, ChevronRight, Clock, Tag, Users } from 'lucide-react';
import Timeline from '../components/Timeline';
import { Encabezado, Pastilla, TituloSeccion } from '../components/ui';
import { espacioPorId } from '../data';
import { fechaLarga, hoyISO, sumarDias } from '../lib/fechas';
import { porHora } from '../lib/reglas';
import type { Borrador, EspacioId, Reserva } from '../types';

interface Props {
  reservas: Reserva[];
  borradores: Borrador[];
  fecha: string;
  onFecha: (f: string) => void;
  onSolicitar: (id: EspacioId) => void;
}

export default function Disponibilidad({ reservas, borradores, fecha, onFecha, onSolicitar }: Props) {
  const delDia = reservas.filter((r) => r.fecha === fecha && (r.estado === 'aprobada' || r.estado === 'pendiente')).sort(porHora);
  const dias = Array.from({ length: 7 }, (_, i) => sumarDias(hoyISO(), i));

  return (
    <div className="animar-entrada">
      <Encabezado titulo="Disponibilidad" subtitulo="Horario de los 3 espacios. Toca un espacio para solicitarlo." />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button className="btn-ghost px-3" onClick={() => onFecha(sumarDias(fecha, -1))} aria-label="Día anterior">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {dias.map((d) => {
            const activo = d === fecha;
            const [y, m, dd] = d.split('-').map(Number);
            const f = new Date(y, m - 1, dd);
            return (
              <button
                key={d}
                onClick={() => onFecha(d)}
                className={`flex w-14 shrink-0 flex-col items-center rounded-xl py-2 text-xs transition ${
                  activo ? 'bg-lasalle-navy text-white shadow' : 'bg-white text-tinta ring-1 ring-lasalle-line hover:bg-lasalle-sky'
                }`}
              >
                <span className="uppercase opacity-70">{f.toLocaleDateString('es-PE', { weekday: 'short' }).replace('.', '')}</span>
                <span className="text-lg font-bold">{dd}</span>
              </button>
            );
          })}
        </div>
        <button className="btn-ghost px-3" onClick={() => onFecha(sumarDias(fecha, 1))} aria-label="Día siguiente">
          <ChevronRight className="h-4 w-4" />
        </button>
        <input type="date" className="input w-auto" value={fecha} onChange={(e) => e.target.value && onFecha(e.target.value)} />
      </div>

      <TituloSeccion>{fechaLarga(fecha)}</TituloSeccion>
      <Timeline reservas={reservas} borradores={borradores} fecha={fecha} onElegirEspacio={onSolicitar} />

      <TituloSeccion>Reservas del día</TituloSeccion>
      {delDia.length === 0 ? (
        <div className="card p-8 text-center text-sm text-slate-500">Los 3 espacios están libres este día.</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {delDia.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="truncate font-medium text-lasalle-navy">{r.titulo}</div>
                  <div className="text-xs text-slate-500">{espacioPorId(r.espacioId).corto}</div>
                </div>
                <Pastilla estado={r.estado} />
              </div>
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                <span className="flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-lasalle-blue" /> {r.inicio}–{r.fin}
                </span>
                <span className="flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-lasalle-blue" /> {r.aforo}
                </span>
                <span className="flex items-center gap-1">
                  <Tag className="h-3.5 w-3.5 text-lasalle-blue" /> {r.tipo}
                </span>
              </div>
              <div className="mt-2 text-[11px] text-slate-400">
                {r.solicitante} · {r.rol}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
