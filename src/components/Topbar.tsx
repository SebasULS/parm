import { Bell, ChevronDown, LogOut, Menu, ShieldCheck } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import logoUls from '../assets/logo-uls.svg';
import type { Usuario } from '../types';

interface Props {
  usuario: Usuario;
  onMenu: () => void;
  pendientes: number;
  onSalir: () => void;
  onPendientes: () => void;
  conectado: boolean;
  enLinea: number;
}

const iniciales = (nombre: string) =>
  nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join('');

export default function Topbar({ usuario, onMenu, pendientes, onSalir, onPendientes, conectado, enLinea }: Props) {
  const [abierto, setAbierto] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cerrar = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setAbierto(false);
    };
    document.addEventListener('mousedown', cerrar);
    return () => document.removeEventListener('mousedown', cerrar);
  }, []);

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-3 bg-lasalle-navy px-4 text-white shadow-md sm:px-6">
      <button onClick={onMenu} className="rounded-lg p-2 text-sky-300 transition hover:bg-white/10" aria-label="Abrir menú">
        <Menu className="h-7 w-7" strokeWidth={2.5} />
      </button>

      {/* El SVG viene en azul marino; se muestra en blanco sobre la barra */}
      <img src={logoUls} alt="Universidad La Salle" className="h-8 w-auto select-none brightness-0 invert sm:h-9" draggable={false} />

      <div className="ml-auto flex items-center gap-3 sm:gap-5">
        <span
          className="hidden items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] text-white/85 md:flex"
          title={conectado ? 'Conectado en tiempo real' : 'Reconectando…'}
        >
          <span className={`h-2 w-2 rounded-full ${conectado ? 'animate-pulse bg-[#7BE08A]' : 'bg-amber-400'}`} />
          {conectado ? `En vivo · ${enLinea} ${enLinea === 1 ? 'persona' : 'personas'}` : 'Reconectando…'}
        </span>
        <button
          onClick={onPendientes}
          disabled={usuario.rol !== 'autoridad'}
          className="relative grid h-6 w-6 place-items-center rounded-full bg-lasalle-blue disabled:cursor-default"
          aria-label={pendientes ? `${pendientes} solicitudes pendientes` : 'Notificaciones'}
          title={pendientes ? `${pendientes} solicitudes por revisar` : 'Sin solicitudes pendientes'}
        >
          <Bell className="h-3 w-3" fill="currentColor" />
          {pendientes > 0 && (
            <span className="absolute -right-1.5 -top-1.5 grid h-3.5 min-w-3.5 place-items-center rounded-full bg-amarillo-bg px-0.5 text-[9px] font-bold text-amarillo-text">
              {pendientes}
            </span>
          )}
        </button>

        <div className="relative" ref={ref}>
          <button onClick={() => setAbierto((v) => !v)} className="flex items-center gap-3 rounded-xl py-1 pl-2 pr-1 transition hover:bg-white/10">
            <div className="hidden text-right leading-tight sm:block">
              <div className="text-xs font-medium uppercase">{usuario.nombre}</div>
              <div className="text-[10px] text-white/75">{usuario.email}</div>
            </div>
            {usuario.foto ? (
              <img src={usuario.foto} alt="" referrerPolicy="no-referrer" className="h-9 w-9 rounded-full ring-2 ring-white/40" />
            ) : (
              <div className="grid h-9 w-9 place-items-center rounded-full bg-white text-sm font-bold text-lasalle-navy ring-2 ring-white/40">
                {iniciales(usuario.nombre)}
              </div>
            )}
            <ChevronDown className={`hidden h-4 w-4 text-sky-300 transition sm:block ${abierto ? 'rotate-180' : ''}`} />
          </button>

          {abierto && (
            <div className="absolute right-0 top-full mt-2 w-64 overflow-hidden rounded-xl bg-white text-tinta shadow-2xl ring-1 ring-lasalle-line">
              <div className="border-b border-lasalle-line px-4 py-3">
                <div className="truncate text-sm font-medium">{usuario.nombre}</div>
                <div className="truncate text-xs text-slate-500">{usuario.email}</div>
                <span
                  className={`mt-2 inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
                    usuario.rol === 'autoridad' ? 'bg-lasalle-navy text-white' : 'bg-lasalle-sky text-lasalle-navy'
                  }`}
                >
                  {usuario.rol === 'autoridad' && <ShieldCheck className="h-3 w-3" />}
                  {usuario.rol === 'autoridad' ? 'Autoridad' : `Solicitante · ${usuario.tipo}`}
                </span>
              </div>
              <button onClick={onSalir} className="flex w-full items-center gap-2 px-4 py-3 text-left text-sm text-rosa-text hover:bg-rosa-bg/20">
                <LogOut className="h-4 w-4" /> Cerrar sesión
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
