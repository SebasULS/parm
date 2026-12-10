import { useCallback, useEffect, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import Sidebar from './components/Sidebar';
import Topbar from './components/Topbar';
import { Toast } from './components/ui';
import { espacioPorId } from './data';
import { ErrorApi, api, sesion } from './lib/api';
import { hoyISO, sumarDias } from './lib/fechas';
import Admin from './pages/Admin';
import Disponibilidad from './pages/Disponibilidad';
import Equipamiento from './pages/Equipamiento';
import Inicio from './pages/Inicio';
import Login from './pages/Login';
import MisReservas from './pages/MisReservas';
import QrPagina from './pages/QrPagina';
import Reportes from './pages/Reportes';
import Solicitar from './pages/Solicitar';
import Solicitudes from './pages/Solicitudes';
import Usuarios from './pages/Usuarios';
import type { Borrador, Equipo, EspacioId, NuevaReserva, Pagina, Reserva, Usuario } from './types';

const PAGINAS: Pagina[] = ['inicio', 'disponibilidad', 'solicitar', 'mis-reservas', 'solicitudes', 'admin', 'usuarios', 'reportes', 'equipamiento', 'qr'];
const SOLO_AUTORIDAD: Pagina[] = ['admin', 'usuarios', 'solicitudes', 'reportes', 'equipamiento', 'qr'];

export interface Enlaces {
  asistenciaUrl: string;
  paginaUrl: string;
}

function paginaDeUrl(): Pagina {
  const p = new URLSearchParams(window.location.search).get('pagina') as Pagina | null;
  return p && PAGINAS.includes(p) ? p : 'inicio';
}

export default function App() {
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    if (!sesion.token) {
      setCargando(false);
      return;
    }
    api<Usuario>('/auth/me')
      .then(setUsuario)
      .catch(() => sesion.borrar())
      .finally(() => setCargando(false));
  }, []);

  const salir = () => {
    sesion.borrar();
    setUsuario(null);
  };

  if (cargando) {
    return (
      <div className="grid min-h-screen place-items-center text-sm text-lasalle-navy/60">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 animate-ping rounded-full bg-lasalle-blue" /> Cargando…
        </div>
      </div>
    );
  }

  if (!usuario) {
    return (
      <Login
        onEntrar={(token, u) => {
          sesion.guardar(token);
          setUsuario(u);
        }}
      />
    );
  }

  return <Aplicacion usuario={usuario} onSalir={salir} />;
}

function Aplicacion({ usuario, onSalir }: { usuario: Usuario; onSalir: () => void }) {
  const esAutoridad = usuario.rol === 'autoridad';
  const [pagina, setPaginaEstado] = useState<Pagina>(() => {
    const p = paginaDeUrl();
    return SOLO_AUTORIDAD.includes(p) && !esAutoridad ? 'inicio' : p;
  });
  const [reservas, setReservas] = useState<Reserva[]>([]);
  const [equipos, setEquipos] = useState<Equipo[]>([]);
  const [enlaces, setEnlaces] = useState<Enlaces>({ asistenciaUrl: '', paginaUrl: '' });
  const [version, setVersion] = useState(0);
  const [espacioSel, setEspacioSel] = useState<EspacioId>('benito');
  const [fechaVista, setFechaVista] = useState(hoyISO());
  const [menu, setMenu] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const temporizador = useRef<number>();
  // Tiempo real
  const socketRef = useRef<Socket | null>(null);
  const [conectado, setConectado] = useState(false);
  const [enLinea, setEnLinea] = useState(0);
  const [borradores, setBorradores] = useState<Borrador[]>([]);
  const [miSocket, setMiSocket] = useState<string | undefined>();

  const avisar = (m: string) => {
    setToast(m);
    window.clearTimeout(temporizador.current);
    temporizador.current = window.setTimeout(() => setToast(null), 4000);
  };

  const manejarError = useCallback(
    (e: unknown) => {
      if (e instanceof ErrorApi && e.estado === 401) onSalir();
      else avisar((e as Error).message);
    },
    [onSalir],
  );

  const setPagina = (p: Pagina) => {
    setPaginaEstado(p);
    const url = new URL(window.location.href);
    if (p === 'inicio') url.searchParams.delete('pagina');
    else url.searchParams.set('pagina', p);
    window.history.replaceState(null, '', url);
  };

  const cargar = useCallback(async () => {
    const hoy = hoyISO();
    try {
      const datos = await api<Reserva[]>(`/reservas?desde=${sumarDias(hoy, -90)}&hasta=${sumarDias(hoy, 180)}`);
      setReservas(datos);
      setVersion((v) => v + 1);
    } catch (e) {
      manejarError(e);
    }
  }, [manejarError]);

  const cargarEquipos = useCallback(async () => {
    try {
      setEquipos(await api<Equipo[]>('/equipamiento'));
    } catch (e) {
      manejarError(e);
    }
  }, [manejarError]);

  useEffect(() => {
    if (esAutoridad) api<Enlaces>('/otros/enlaces').then(setEnlaces).catch(manejarError);
  }, [esAutoridad, manejarError]);

  // Carga inicial + actualización en tiempo real (WebSocket autenticado con la sesión)
  useEffect(() => {
    cargar();
    cargarEquipos();
    const socket = io({ path: '/socket.io', transports: ['websocket', 'polling'], auth: { token: sesion.token } });
    socketRef.current = socket;
    socket.on('connect', () => {
      setConectado(true);
      setMiSocket(socket.id);
      cargar(); // por si algo cambió mientras estaba desconectado
    });
    socket.on('disconnect', () => setConectado(false));
    socket.on('reservas:cambio', () => cargar());
    socket.on('equipamiento:cambio', () => cargarEquipos());
    socket.on('borradores', (lista: Borrador[]) => setBorradores(lista));
    socket.on('presencia', (p: { personas: number }) => setEnLinea(p.personas));
    socket.on('notificacion', (n: { mensaje: string }) => {
      avisar(n.mensaje);
      cargar();
    });
    socket.on('sesion:invalida', () => onSalir());
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [cargar, cargarEquipos, onSalir]);

  const publicarBorrador = useCallback((b: Pick<Borrador, 'espacioId' | 'fecha' | 'inicio' | 'fin'> | null) => {
    const s = socketRef.current;
    if (!s) return;
    if (b) s.emit('borrador:actualizar', b);
    else s.emit('borrador:quitar');
  }, []);

  const borradoresAjenos = borradores.filter((b) => b.socketId !== miSocket);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [pagina]);

  const irSolicitar = (id: EspacioId) => {
    setEspacioSel(id);
    setPagina('solicitar');
  };

  const crear = async (r: NuevaReserva) => {
    const creada = await api<Reserva>('/reservas', { metodo: 'POST', cuerpo: r });
    await cargar();
    setFechaVista(creada.fecha);
    setPagina('mis-reservas');
    avisar(`Solicitud ${creada.codigo} enviada. Te llegó un correo de confirmación; la respuesta llegará en 48 h.`);
  };

  const decidir = async (id: string, accion: 'aprobar' | 'rechazar', motivo?: string) => {
    try {
      const r = await api<Reserva>(`/reservas/${id}/${accion}`, { metodo: 'PATCH', cuerpo: { motivo } });
      await cargar();
      avisar(`${accion === 'aprobar' ? 'Aprobada' : 'Rechazada'}: «${r.titulo}» en ${espacioPorId(r.espacioId).corto}. Se notificó por correo.`);
    } catch (e) {
      manejarError(e);
    }
  };

  const pendientes = esAutoridad ? reservas.filter((r) => r.estado === 'pendiente').length : 0;

  return (
    <div className="flex min-h-screen flex-col">
      <Topbar
        usuario={usuario}
        onMenu={() => setMenu((v) => !v)}
        pendientes={pendientes}
        onSalir={onSalir}
        onPendientes={() => setPagina('admin')}
        conectado={conectado}
        enLinea={enLinea}
      />
      <div className="flex flex-1">
        <Sidebar
          pagina={pagina}
          onNavegar={setPagina}
          abierto={menu}
          onCerrar={() => setMenu(false)}
          esAutoridad={esAutoridad}
          asistenciaUrl={enlaces.asistenciaUrl}
        />
        <main className="min-w-0 flex-1 px-4 py-8 sm:px-8 lg:px-12 xl:px-16">
          <div className="mx-auto max-w-7xl">
            {pagina === 'inicio' && (
              <Inicio
                reservas={reservas}
                borradores={borradoresAjenos}
                espacioSel={espacioSel}
                onElegir={setEspacioSel}
                onSolicitar={irSolicitar}
                onVerDisponibilidad={() => setPagina('disponibilidad')}
              />
            )}
            {pagina === 'disponibilidad' && (
              <Disponibilidad
                reservas={reservas}
                borradores={borradoresAjenos}
                fecha={fechaVista}
                onFecha={setFechaVista}
                onSolicitar={irSolicitar}
              />
            )}
            {pagina === 'solicitar' && (
              <Solicitar
                reservas={reservas}
                espacioId={espacioSel}
                equipamiento={equipos.filter((e) => e.espacioId === espacioSel).map((e) => e.nombre)}
                rolInicial={usuario.tipo}
                borradores={borradoresAjenos}
                onBorrador={publicarBorrador}
                onCambiarEspacio={setEspacioSel}
                onCrear={crear}
              />
            )}
            {pagina === 'mis-reservas' && <MisReservas version={version} onError={manejarError} onAviso={avisar} />}
            {esAutoridad && pagina === 'admin' && <Admin reservas={reservas} onDecidir={decidir} />}
            {esAutoridad && pagina === 'usuarios' && <Usuarios yo={usuario} onError={manejarError} onAviso={avisar} />}
            {esAutoridad && pagina === 'solicitudes' && <Solicitudes version={version} onError={manejarError} />}
            {esAutoridad && pagina === 'reportes' && <Reportes version={version} onError={manejarError} />}
            {esAutoridad && pagina === 'equipamiento' && <Equipamiento equipos={equipos} onCambio={cargarEquipos} onError={manejarError} onAviso={avisar} />}
            {esAutoridad && pagina === 'qr' && <QrPagina url={enlaces.paginaUrl} />}
          </div>
          <footer className="mx-auto mt-16 max-w-7xl border-t border-lasalle-line pt-6 text-center text-xs text-slate-400">
            Reserva de Espacios · Parmenia Open Challenge 2026 · Universidad La Salle
          </footer>
        </main>
      </div>
      <Toast mensaje={toast} />
    </div>
  );
}
