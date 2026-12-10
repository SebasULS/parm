import { ArrowRight, Building2, CalendarPlus, Clock, Trees, Users } from 'lucide-react';
import Timeline from '../components/Timeline';
import Visor3D from '../components/Visor3D';
import { Encabezado, Pastilla, PastillaLibre, TituloSeccion } from '../components/ui';
import { ESPACIOS, espacioPorId } from '../data';
import { fechaLarga, hoyISO } from '../lib/fechas';
import { ocupadoAhora, porHora } from '../lib/reglas';
import type { Borrador, EspacioId, Reserva } from '../types';

interface Props {
  reservas: Reserva[];
  borradores: Borrador[];
  espacioSel: EspacioId;
  onElegir: (id: EspacioId) => void;
  onSolicitar: (id: EspacioId) => void;
  onVerDisponibilidad: () => void;
}

export default function Inicio({ reservas, borradores, espacioSel, onElegir, onSolicitar, onVerDisponibilidad }: Props) {
  const hoy = hoyISO();
  const esp = espacioPorId(espacioSel);
  const actual = ocupadoAhora(esp.id, reservas);
  const deHoy = reservas
    .filter((r) => r.espacioId === esp.id && r.fecha === hoy && (r.estado === 'aprobada' || r.estado === 'pendiente'))
    .sort(porHora);

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="Reserva de espacios"
        subtitulo={`${fechaLarga(hoy)} · Explora los espacios en 3D y revisa su disponibilidad en tiempo real.`}
        accion={
          <button className="btn-primary" onClick={() => onSolicitar(espacioSel)}>
            <CalendarPlus className="h-4 w-4" /> Nueva solicitud
          </button>
        }
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_360px]">
        {/* Visor 3D */}
        <div className="card overflow-hidden">
          <div className="flex flex-wrap gap-2 border-b border-lasalle-line p-3">
            {ESPACIOS.map((e) => {
              const Icono = e.tipo === 'exterior' ? Trees : Building2;
              const activo = e.id === espacioSel;
              return (
                <button
                  key={e.id}
                  onClick={() => onElegir(e.id)}
                  className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm transition ${
                    activo ? 'bg-lasalle-navy text-white shadow' : 'bg-lasalle-sky/60 text-lasalle-navy hover:bg-lasalle-sky'
                  }`}
                >
                  <Icono className="h-4 w-4" strokeWidth={1.8} />
                  {e.corto}
                </button>
              );
            })}
          </div>
          <Visor3D espacioId={espacioSel} resaltados={actual?.aforo ?? 0} className="h-[320px] sm:h-[440px]" />
        </div>

        {/* Ficha del espacio */}
        <div className="card flex flex-col p-6">
          <PastillaLibre libre={!actual} />
          <h3 className="mt-4 text-lg font-bold leading-snug text-lasalle-navy">{esp.nombre}</h3>
          <p className="mt-1 text-sm text-slate-500">{esp.descripcion}</p>

          <div className="mt-4 flex items-center gap-2 text-sm text-tinta">
            <Users className="h-4 w-4 text-lasalle-blue" />
            Capacidad: <b>{esp.capacidad}</b> personas{esp.tipo === 'exterior' && ' (referencial)'}
          </div>
          <div className="mt-3 flex flex-wrap gap-1.5">
            {esp.usos.map((u) => (
              <span key={u} className="rounded-full bg-celeste-bg/70 px-2.5 py-1 text-[11px] text-lasalle-navy">
                {u}
              </span>
            ))}
          </div>

          {actual && (
            <div className="mt-4 rounded-xl bg-rosa-bg/40 p-3 text-xs text-rosa-text">
              En curso: <b>{actual.titulo}</b> hasta las {actual.fin} · {actual.aforo} asistentes
            </div>
          )}

          <div className="mt-5 text-xs font-medium uppercase tracking-wide text-slate-500">Hoy en este espacio</div>
          <ul className="mt-2 flex-1 space-y-2">
            {deHoy.length === 0 && <li className="text-sm text-slate-400">Sin reservas para hoy.</li>}
            {deHoy.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-xl border border-lasalle-line px-3 py-2">
                <Clock className="h-4 w-4 shrink-0 text-lasalle-blue" />
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[13px] font-medium">{r.titulo}</div>
                  <div className="text-[11px] text-slate-500">
                    {r.inicio}–{r.fin}
                  </div>
                </div>
                <Pastilla estado={r.estado} />
              </li>
            ))}
          </ul>

          <button className="btn-navy mt-5 w-full" onClick={() => onSolicitar(esp.id)}>
            Reservar este espacio <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      <TituloSeccion>Espacios</TituloSeccion>
      <div className="grid gap-4 sm:grid-cols-3">
        {ESPACIOS.map((e) => {
          const ocupado = ocupadoAhora(e.id, reservas);
          return (
            <button
              key={e.id}
              onClick={() => onElegir(e.id)}
              className={`flex items-center justify-between gap-3 rounded-lg px-4 py-3 text-left text-sm transition hover:-translate-y-0.5 hover:shadow-card ${
                ocupado ? 'bg-rosa-bg text-rosa-text' : 'bg-celeste-bg text-lasalle-navy'
              } ${e.id === espacioSel ? 'ring-2 ring-lasalle-navy/40' : ''}`}
            >
              <span>
                <span className="block font-medium">{e.corto}</span>
                <span className="text-xs opacity-80">{ocupado ? `Ocupado hasta ${ocupado.fin}` : 'Disponible ahora'}</span>
              </span>
              <span className={`text-lg font-medium ${ocupado ? 'text-[#E2572B]' : 'text-[#62B33A]'}`}>{e.capacidad}</span>
            </button>
          );
        })}
      </div>

      <TituloSeccion
        extra={
          <button onClick={onVerDisponibilidad} className="shrink-0 text-xs font-medium text-lasalle-blue hover:underline">
            Ver otros días →
          </button>
        }
      >
        Disponibilidad de hoy
      </TituloSeccion>
      <Timeline reservas={reservas} borradores={borradores} fecha={hoy} onElegirEspacio={onElegir} />
    </div>
  );
}
