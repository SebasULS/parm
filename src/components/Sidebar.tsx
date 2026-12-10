import {
  BarChart3,
  CalendarDays,
  CalendarPlus,
  ChevronDown,
  ClipboardList,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  Home,
  LayoutGrid,
  QrCode,
  ShieldCheck,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import estrella from '../assets/iso-logoestrella.svg';
import type { Pagina } from '../types';

const ITEMS: { id: Pagina; texto: string; icono: typeof Home; autoridad?: boolean }[] = [
  { id: 'inicio', texto: 'Inicio', icono: Home },
  { id: 'disponibilidad', texto: 'Disponibilidad', icono: CalendarDays },
  { id: 'solicitar', texto: 'Solicitar reserva', icono: CalendarPlus },
  { id: 'mis-reservas', texto: 'Mis reservas', icono: ClipboardList },
  { id: 'admin', texto: 'Panel administrador', icono: ShieldCheck, autoridad: true },
  { id: 'usuarios', texto: 'Usuarios y permisos', icono: Users, autoridad: true },
  { id: 'solicitudes', texto: 'Reportes por solicitud', icono: FileText, autoridad: true },
  { id: 'reportes', texto: 'Reportes de uso', icono: BarChart3, autoridad: true },
];

// Apartado "Otros" (solo autoridad). "asistencia" abre la hoja de cálculo en otra pestaña.
const OTROS: { id: Pagina | 'asistencia'; texto: string; icono: typeof Home }[] = [
  { id: 'asistencia', texto: 'Registro de asistencia', icono: FileSpreadsheet },
  { id: 'equipamiento', texto: 'Equipamiento', icono: Wrench },
  { id: 'qr', texto: 'QR de la página', icono: QrCode },
];

interface Props {
  pagina: Pagina;
  onNavegar: (p: Pagina) => void;
  abierto: boolean;
  onCerrar: () => void;
  esAutoridad: boolean;
  asistenciaUrl: string;
}

const claseItem = (activo: boolean) =>
  `flex w-full items-center gap-3 rounded-lg py-2.5 pl-8 pr-3 text-left text-[13px] transition ${
    activo ? 'bg-lasalle-sky/70 font-medium text-lasalle-blue' : 'text-tinta hover:bg-slate-50'
  }`;
const claseIcono = (activo: boolean) => `h-5 w-5 ${activo ? 'text-lasalle-blue' : 'text-lasalle-navy'}`;

function Contenido({ pagina, onNavegar, esAutoridad, asistenciaUrl }: Pick<Props, 'pagina' | 'onNavegar' | 'esAutoridad' | 'asistenciaUrl'>) {
  return (
    <nav className="p-2">
      <div className="mb-1 flex items-center gap-3 rounded-lg bg-lasalle-sky px-3 py-2.5 text-sm font-medium text-lasalle-blue">
        <img src={estrella} alt="" className="h-5 w-5" draggable={false} />
        Espacios
        <ChevronDown className="ml-auto h-4 w-4" />
      </div>
      <ul className="space-y-0.5">
        {ITEMS.filter((i) => !i.autoridad || esAutoridad).map(({ id, texto, icono: Icono }) => {
          const activo = pagina === id;
          return (
            <li key={id}>
              <button onClick={() => onNavegar(id)} className={claseItem(activo)}>
                <Icono className={claseIcono(activo)} strokeWidth={1.5} />
                {texto}
              </button>
            </li>
          );
        })}
      </ul>

      {esAutoridad && (
        <>
          <div className="mb-1 mt-4 flex items-center gap-3 rounded-lg bg-lasalle-sky px-3 py-2.5 text-sm font-medium text-lasalle-blue">
            <LayoutGrid className="h-5 w-5" strokeWidth={1.5} />
            Otros
            <ChevronDown className="ml-auto h-4 w-4" />
          </div>
          <ul className="space-y-0.5">
            {OTROS.map(({ id, texto, icono: Icono }) => {
              if (id === 'asistencia') {
                return (
                  <li key={id}>
                    {asistenciaUrl ? (
                      <a href={asistenciaUrl} target="_blank" rel="noopener noreferrer" className={claseItem(false)}>
                        <Icono className={claseIcono(false)} strokeWidth={1.5} />
                        {texto}
                        <ExternalLink className="ml-auto h-3.5 w-3.5 text-slate-400" />
                      </a>
                    ) : (
                      <span className={`${claseItem(false)} cursor-not-allowed opacity-50`} title="Falta ASISTENCIA_URL en server/.env">
                        <Icono className={claseIcono(false)} strokeWidth={1.5} />
                        {texto}
                      </span>
                    )}
                  </li>
                );
              }
              const activo = pagina === id;
              return (
                <li key={id}>
                  <button onClick={() => onNavegar(id)} className={claseItem(activo)}>
                    <Icono className={claseIcono(activo)} strokeWidth={1.5} />
                    {texto}
                  </button>
                </li>
              );
            })}
          </ul>
        </>
      )}
    </nav>
  );
}

export default function Sidebar({ pagina, onNavegar, abierto, onCerrar, esAutoridad, asistenciaUrl }: Props) {
  return (
    <>
      {/* Escritorio */}
      <aside className="sticky top-16 hidden h-[calc(100vh-4rem)] w-60 shrink-0 overflow-y-auto border-r border-lasalle-line bg-white lg:block">
        <Contenido pagina={pagina} onNavegar={onNavegar} esAutoridad={esAutoridad} asistenciaUrl={asistenciaUrl} />
      </aside>

      {/* Móvil / tablet: cajón deslizable */}
      <div
        className={`fixed inset-0 z-50 bg-lasalle-navy/40 backdrop-blur-[2px] transition-opacity lg:hidden ${
          abierto ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
        onClick={onCerrar}
      />
      <aside
        className={`fixed left-0 top-0 z-50 h-full w-72 bg-white shadow-2xl transition-transform duration-300 lg:hidden ${
          abierto ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between bg-lasalle-navy px-4 text-white">
          <span className="font-bold">Menú</span>
          <button onClick={onCerrar} className="rounded-lg p-2 hover:bg-white/10" aria-label="Cerrar menú">
            <X className="h-5 w-5" />
          </button>
        </div>
        <Contenido
          esAutoridad={esAutoridad}
          asistenciaUrl={asistenciaUrl}
          pagina={pagina}
          onNavegar={(p) => {
            onNavegar(p);
            onCerrar();
          }}
        />
      </aside>
    </>
  );
}
