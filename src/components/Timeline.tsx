import { Building2, Trees } from 'lucide-react';
import { ESPACIOS } from '../data';
import { aMinutos, hoyISO } from '../lib/fechas';
import { REGLAS } from '../lib/reglas';
import type { Borrador, EspacioId, Reserva } from '../types';

const INI = REGLAS.aperturaMin;
const FIN = REGLAS.cierreMin;
const HORAS = Array.from({ length: (FIN - INI) / 60 + 1 }, (_, i) => INI / 60 + i);

const pos = (min: number) => ((min - INI) / (FIN - INI)) * 100;

interface Props {
  reservas: Reserva[];
  fecha: string;
  onElegirEspacio?: (id: EspacioId) => void;
  /** Solicitudes que otras personas están llenando ahora mismo */
  borradores?: Borrador[];
}

export default function Timeline({ reservas, fecha, onElegirEspacio, borradores = [] }: Props) {
  const ahora = new Date();
  const minAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const mostrarAhora = fecha === hoyISO() && minAhora >= INI && minAhora <= FIN;

  return (
    <div className="card overflow-x-auto">
      <div className="min-w-[780px] p-5">
        {/* Horas */}
        <div className="relative mb-2 ml-48 h-4 text-[11px] text-slate-400">
          {HORAS.map((h) => (
            <span key={h} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${pos(h * 60)}%` }}>
              {String(h).padStart(2, '0')}:00
            </span>
          ))}
        </div>

        <div className="space-y-3">
          {ESPACIOS.map((e) => {
            const delDia = reservas.filter((r) => r.espacioId === e.id && r.fecha === fecha && (r.estado === 'aprobada' || r.estado === 'pendiente'));
            const Icono = e.tipo === 'exterior' ? Trees : Building2;
            return (
              <div key={e.id} className="flex items-stretch">
                <button
                  onClick={() => onElegirEspacio?.(e.id)}
                  className="mr-3 flex w-[180px] shrink-0 items-center gap-2.5 rounded-xl bg-celeste-bg/60 px-3 py-2 text-left transition hover:bg-celeste-bg"
                >
                  <Icono className="h-5 w-5 shrink-0 text-lasalle-navy" strokeWidth={1.6} />
                  <span className="leading-tight">
                    <span className="block text-[13px] font-medium text-lasalle-navy">{e.corto}</span>
                    <span className="text-[11px] text-slate-500">{e.capacidad} personas</span>
                  </span>
                </button>

                <div
                  className="relative h-14 flex-1 rounded-xl ring-1 ring-inset ring-lasalle-line"
                  style={{
                    backgroundImage: 'linear-gradient(90deg, #E8EEF4 1px, transparent 1px)',
                    backgroundSize: `${100 / (HORAS.length - 1)}% 100%`,
                  }}
                >
                  {delDia.map((r) => {
                    const izq = pos(aMinutos(r.inicio));
                    const ancho = pos(aMinutos(r.fin)) - izq;
                    const aprobada = r.estado === 'aprobada';
                    return (
                      <div
                        key={r.id}
                        title={`${r.titulo} · ${r.inicio}–${r.fin} · ${r.solicitante}`}
                        className={`absolute top-1.5 bottom-1.5 overflow-hidden rounded-lg px-2 py-1 text-[11px] leading-tight shadow-sm transition hover:z-10 hover:scale-[1.02] ${
                          aprobada
                            ? 'bg-lasalle-blue text-white'
                            : 'border border-dashed border-amarillo-text/60 bg-amarillo-bg/80 text-amarillo-text'
                        }`}
                        style={{ left: `${izq}%`, width: `${ancho}%` }}
                      >
                        <div className="truncate font-medium">{r.titulo}</div>
                        <div className="truncate opacity-80">
                          {r.inicio}–{r.fin}
                        </div>
                      </div>
                    );
                  })}
                  {borradores
                    .filter((b) => b.espacioId === e.id && b.fecha === fecha)
                    .map((b) => {
                      const izq = pos(Math.max(INI, aMinutos(b.inicio)));
                      const ancho = pos(Math.min(FIN, aMinutos(b.fin))) - izq;
                      if (ancho <= 0) return null;
                      return (
                        <div
                          key={b.socketId}
                          title={`${b.nombre} está llenando una solicitud para ${b.inicio}–${b.fin}`}
                          className="absolute bottom-0 z-10 h-1.5 animate-pulse rounded-full bg-amber-400"
                          style={{ left: `${izq}%`, width: `${ancho}%` }}
                        />
                      );
                    })}
                  {mostrarAhora && (
                    <div className="absolute -top-1 -bottom-1 z-20 w-0.5 bg-rosa-text" style={{ left: `${pos(minAhora)}%` }}>
                      <span className="absolute -top-1 left-1/2 h-2 w-2 -translate-x-1/2 rounded-full bg-rosa-text" />
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 pl-48 text-[11px] text-slate-500">
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded bg-lasalle-blue" /> Aprobada
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded border border-dashed border-amarillo-text bg-amarillo-bg" /> Pendiente de aprobación
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-1.5 w-3 rounded-full bg-amber-400" /> Alguien lo está solicitando ahora
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-3 w-0.5 bg-rosa-text" /> Hora actual
          </span>
        </div>
      </div>
    </div>
  );
}
