import { AlertTriangle, HelpCircle } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import type { EstadoReserva } from '../types';

export function TituloSeccion({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className="mb-5 mt-10 flex items-center gap-4">
      <h2 className="shrink-0 text-base font-bold text-lasalle-navy">{children}</h2>
      <div className="h-px flex-1 border-t border-dashed border-lasalle-navy/40" />
      {extra}
    </div>
  );
}

export function Encabezado({ titulo, subtitulo, accion }: { titulo: string; subtitulo?: string; accion?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold text-lasalle-navy">{titulo}</h1>
        {subtitulo && <p className="mt-1 text-sm text-slate-500">{subtitulo}</p>}
      </div>
      {accion}
    </div>
  );
}

const ESTILO_ESTADO: Record<EstadoReserva, string> = {
  aprobada: 'bg-verde-bg text-verde-text',
  pendiente: 'bg-amarillo-bg text-amarillo-text',
  rechazada: 'bg-rosa-bg text-rosa-text',
  cancelada: 'bg-slate-100 text-slate-500 line-through',
};
const TEXTO_ESTADO: Record<EstadoReserva, string> = {
  aprobada: 'Aprobada',
  pendiente: 'Pendiente',
  rechazada: 'Rechazada',
  cancelada: 'Cancelada',
};

export function Pastilla({ estado }: { estado: EstadoReserva }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-medium ${ESTILO_ESTADO[estado]}`}>
      {TEXTO_ESTADO[estado]}
    </span>
  );
}

export function PastillaLibre({ libre }: { libre: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
        libre ? 'bg-verde-bg text-verde-text' : 'bg-rosa-bg text-rosa-text'
      }`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${libre ? 'bg-verde-text' : 'bg-rosa-text'} animate-pulse`} />
      {libre ? 'Disponible ahora' : 'Ocupado ahora'}
    </span>
  );
}

/** Barra de progreso al estilo "Desarrollo de carrera" de la intranet. */
export function Barra({ valor, max, etiqueta }: { valor: number; max: number; etiqueta?: string }) {
  const pct = Math.max(0, Math.min(100, (valor / max) * 100));
  return (
    <div>
      <div className="mb-2 flex justify-between text-xs">
        <span className="font-medium text-tinta">{etiqueta}</span>
        <span className="text-slate-500">
          <b className="text-tinta">{valor}</b> / {max}
        </span>
      </div>
      <div className="relative h-2 rounded-full bg-lasalle-line/70">
        <div className="h-2 rounded-full bg-lasalle-blue transition-all duration-500" style={{ width: `${pct}%` }} />
        <div
          className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-lasalle-blue bg-white transition-all duration-500"
          style={{ left: `${pct}%` }}
        />
      </div>
      <div className="mt-1.5 text-right text-[11px] text-lasalle-blue">{Math.round(pct)}% del aforo</div>
    </div>
  );
}

export function Toast({ mensaje }: { mensaje: string | null }) {
  return (
    <div
      className={`fixed bottom-5 left-1/2 z-[60] -translate-x-1/2 transition-all duration-300 ${
        mensaje ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-4 opacity-0'
      }`}
    >
      <div className="rounded-xl bg-lasalle-navy px-5 py-3 text-sm text-white shadow-2xl">{mensaje}</div>
    </div>
  );
}

/** Ventana "¿Estás seguro?" con el diseño del sistema (reemplaza a window.confirm). */
export function Confirmar({
  abierto,
  titulo,
  mensaje,
  textoConfirmar = 'Sí, continuar',
  textoVolver = 'Volver',
  peligro = false,
  cargando = false,
  onConfirmar,
  onCerrar,
}: {
  abierto: boolean;
  titulo: string;
  mensaje: ReactNode;
  textoConfirmar?: string;
  textoVolver?: string;
  peligro?: boolean;
  cargando?: boolean;
  onConfirmar: () => void;
  onCerrar: () => void;
}) {
  useEffect(() => {
    if (!abierto) return;
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && !cargando && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [abierto, cargando, onCerrar]);

  if (!abierto) return null;
  const Icono = peligro ? AlertTriangle : HelpCircle;

  return (
    <div className="fixed inset-0 z-[70] grid place-items-center p-4" role="dialog" aria-modal="true" aria-labelledby="confirmar-titulo">
      <div className="absolute inset-0 bg-lasalle-navy/40 backdrop-blur-[2px]" onClick={() => !cargando && onCerrar()} />
      <div className="card animar-entrada relative w-full max-w-md overflow-hidden">
        <div className="h-1 bg-lasalle-blue" />
        <div className="flex gap-4 p-6">
          <div
            className={`grid h-11 w-11 shrink-0 place-items-center rounded-full ${
              peligro ? 'bg-rosa-bg/60 text-rosa-text' : 'bg-lasalle-sky text-lasalle-blue'
            }`}
          >
            <Icono className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <h3 id="confirmar-titulo" className="text-lg font-bold text-lasalle-navy">
              {titulo}
            </h3>
            <div className="mt-1.5 text-sm text-slate-600">{mensaje}</div>
          </div>
        </div>
        <div className="flex justify-end gap-2 border-t border-lasalle-line bg-fondo px-6 py-4">
          <button className="btn-ghost" onClick={onCerrar} disabled={cargando} autoFocus>
            {textoVolver}
          </button>
          <button
            className={peligro ? 'btn bg-rosa-text text-white hover:bg-[#962f25]' : 'btn-navy'}
            onClick={onConfirmar}
            disabled={cargando}
          >
            {cargando ? 'Procesando…' : textoConfirmar}
          </button>
        </div>
      </div>
    </div>
  );
}
