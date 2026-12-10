import { AlertTriangle, Building2, CheckCircle2, Info, Send, Trees } from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import Visor3D from '../components/Visor3D';
import { Barra, Encabezado } from '../components/ui';
import { ESPACIOS, TIPOS_EVENTO, espacioPorId } from '../data';
import { hoyISO, sumarDias } from '../lib/fechas';
import { cruces, seCruzan, validar } from '../lib/reglas';
import type { Borrador, EspacioId, NuevaReserva, Reserva, Rol } from '../types';

interface Props {
  reservas: Reserva[];
  espacioId: EspacioId;
  /** Equipamiento que se puede pedir en el espacio elegido */
  equipamiento: string[];
  rolInicial?: Rol;
  /** Solicitudes que otras personas llenan en este momento (WebSocket) */
  borradores?: Borrador[];
  onBorrador?: (b: Pick<Borrador, 'espacioId' | 'fecha' | 'inicio' | 'fin'> | null) => void;
  onCambiarEspacio: (id: EspacioId) => void;
  onCrear: (r: NuevaReserva) => Promise<void>;
}

export default function Solicitar({ reservas, espacioId, equipamiento, rolInicial = 'Alumno', borradores = [], onBorrador, onCambiarEspacio, onCrear }: Props) {
  const esp = espacioPorId(espacioId);
  const [titulo, setTitulo] = useState('');
  const [rol, setRol] = useState<Rol>(rolInicial);
  const [fecha, setFecha] = useState(sumarDias(hoyISO(), 2));
  const [inicio, setInicio] = useState('10:00');
  const [fin, setFin] = useState('12:00');
  const [aforo, setAforo] = useState(30);
  const [tipo, setTipo] = useState(TIPOS_EVENTO[0]);
  const [equipos, setEquipos] = useState<string[]>([]);
  const [intento, setIntento] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);

  const aforoReal = Math.min(aforo, esp.capacidad);
  const borrador = { espacioId, titulo, fecha, inicio, fin, aforo };
  const errores = useMemo(() => validar(borrador, esp, reservas), [titulo, fecha, inicio, fin, aforo, espacioId, reservas]); // eslint-disable-line
  const { conAprobadas, conPendientes } = useMemo(
    () => (fecha && inicio && fin && fin > inicio ? cruces(borrador, reservas) : { conAprobadas: [], conPendientes: [] }),
    [fecha, inicio, fin, espacioId, reservas], // eslint-disable-line
  );

  // Comparte en tiempo real qué horario estoy llenando (sin datos personales del evento)
  useEffect(() => {
    if (!onBorrador) return;
    const t = window.setTimeout(() => onBorrador(fecha && inicio && fin ? { espacioId, fecha, inicio, fin } : null), 400);
    return () => window.clearTimeout(t);
  }, [espacioId, fecha, inicio, fin, onBorrador]);
  useEffect(() => () => onBorrador?.(null), [onBorrador]);

  const compitiendo = useMemo(
    () =>
      fin > inicio
        ? borradores.filter((b) =>
            seCruzan({ espacioId, fecha, inicio, fin }, { ...b, id: b.socketId, estado: 'pendiente' } as unknown as Reserva),
          )
        : [],
    [borradores, espacioId, fecha, inicio, fin],
  );

  const cambiarEspacio = (id: EspacioId) => {
    onCambiarEspacio(id);
    setEquipos([]);
  };

  const enviar = async (e: FormEvent) => {
    e.preventDefault();
    setIntento(true);
    setErrorServidor(null);
    if (errores.length) return;
    setEnviando(true);
    try {
      await onCrear({ espacioId, titulo: titulo.trim(), rol, fecha, inicio, fin, aforo, tipo, equipamiento: equipos });
    } catch (err) {
      setErrorServidor((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="animar-entrada">
      <Encabezado titulo="Solicitar reserva" subtitulo="Completa los datos del evento. El sistema verifica los cruces de horario al instante." />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_440px]">
        <form onSubmit={enviar} className="card space-y-6 p-5 sm:p-7" noValidate>
          {/* Espacio */}
          <div>
            <span className="label">Espacio</span>
            <div className="grid gap-2 sm:grid-cols-3">
              {ESPACIOS.map((e) => {
                const Icono = e.tipo === 'exterior' ? Trees : Building2;
                const activo = e.id === espacioId;
                return (
                  <button
                    type="button"
                    key={e.id}
                    onClick={() => cambiarEspacio(e.id)}
                    className={`flex items-center gap-3 rounded-xl border p-3 text-left transition ${
                      activo ? 'border-lasalle-blue bg-lasalle-sky ring-2 ring-lasalle-blue/20' : 'border-lasalle-line hover:bg-slate-50'
                    }`}
                  >
                    <Icono className={`h-6 w-6 shrink-0 ${activo ? 'text-lasalle-blue' : 'text-lasalle-navy'}`} strokeWidth={1.5} />
                    <span className="leading-tight">
                      <span className="block text-sm font-medium text-lasalle-navy">{e.corto}</span>
                      <span className="text-[11px] text-slate-500">hasta {e.capacidad} personas</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Datos */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="label" htmlFor="titulo">Nombre del evento</label>
              <input id="titulo" className="input" placeholder="Ej. Charla de innovación tecnológica" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="tipo">Tipo de actividad</label>
              <select id="tipo" className="input" value={tipo} onChange={(e) => setTipo(e.target.value)}>
                {TIPOS_EVENTO.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="rol">Solicito como</label>
              <select id="rol" className="input" value={rol} onChange={(e) => setRol(e.target.value as Rol)}>
                <option>Alumno</option>
                <option>Docente</option>
                <option>Administrativo</option>
              </select>
            </div>
          </div>

          {/* Horario */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="label" htmlFor="fecha">Fecha</label>
              <input id="fecha" type="date" className="input" min={hoyISO()} value={fecha} onChange={(e) => setFecha(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="inicio">Inicio</label>
              <input id="inicio" type="time" step={1800} min="07:00" max="22:00" className="input" value={inicio} onChange={(e) => setInicio(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="fin">Fin</label>
              <input id="fin" type="time" step={1800} min="07:00" max="22:00" className="input" value={fin} onChange={(e) => setFin(e.target.value)} />
            </div>
          </div>

          {/* Cruces en vivo */}
          {conAprobadas.length > 0 ? (
            <div className="flex gap-3 rounded-xl bg-rosa-bg/50 p-4 text-sm text-rosa-text">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>
                <b>Horario no disponible.</b> Se cruza con “{conAprobadas[0].titulo}” ({conAprobadas[0].inicio}–{conAprobadas[0].fin}). Elige
                otro horario u otro espacio.
              </div>
            </div>
          ) : conPendientes.length > 0 ? (
            <div className="flex gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-800">
              <Info className="h-5 w-5 shrink-0" />
              <div>
                Hay {conPendientes.length} solicitud(es) en cola para este horario. Puedes enviar la tuya; el administrador decidirá según la
                prioridad.
              </div>
            </div>
          ) : (
            fin > inicio && (
              <div className="flex gap-3 rounded-xl bg-verde-bg/50 p-4 text-sm text-verde-text">
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <div>
                  <b>¡Horario libre!</b> {esp.corto} está disponible en ese rango.
                </div>
              </div>
            )
          )}

          {compitiendo.length > 0 && (
            <div className="flex gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
              <span className="mt-1 h-2.5 w-2.5 shrink-0 animate-pulse rounded-full bg-amber-400" />
              <div>
                <b>En este momento {compitiendo.length === 1 ? 'otra persona está' : `${compitiendo.length} personas están`} llenando una solicitud</b>{' '}
                para un horario que se cruza con el tuyo ({compitiendo.map((b) => `${b.nombre} ${b.inicio}–${b.fin}`).join(', ')}). Puedes enviar
                la tuya igual: cada solicitud se registra por separado y la autoridad decide.
              </div>
            </div>
          )}

          {/* Aforo */}
          <div>
            <label className="label" htmlFor="aforo">Aforo estimado</label>
            <div className="flex items-center gap-4">
              <input
                id="aforo"
                type="range"
                min={1}
                max={esp.capacidad}
                value={aforoReal}
                onChange={(e) => setAforo(Number(e.target.value))}
                className="flex-1 accent-lasalle-blue"
              />
              <input
                type="number"
                min={1}
                className="input w-24"
                value={aforo}
                onChange={(e) => setAforo(Number(e.target.value))}
              />
            </div>
          </div>

          {/* Equipamiento */}
          <div>
            <span className="label">Equipamiento requerido</span>
            <div className="flex flex-wrap gap-2">
              {equipamiento.length === 0 && <span className="text-xs text-slate-400">Este espacio no tiene equipamiento registrado.</span>}
              {equipamiento.map((eq) => {
                const sel = equipos.includes(eq);
                return (
                  <button
                    type="button"
                    key={eq}
                    onClick={() => setEquipos((l) => (sel ? l.filter((x) => x !== eq) : [...l, eq]))}
                    className={`rounded-full border px-3.5 py-1.5 text-xs transition ${
                      sel ? 'border-lasalle-blue bg-lasalle-blue text-white' : 'border-lasalle-line bg-white text-lasalle-navy hover:bg-lasalle-sky'
                    }`}
                  >
                    {sel ? '✓ ' : '+ '}
                    {eq}
                  </button>
                );
              })}
            </div>
          </div>

          {intento && errores.length > 0 && (
            <ul className="space-y-1 rounded-xl border border-rosa-bg bg-rosa-bg/20 p-4 text-sm text-rosa-text">
              {errores.map((e) => (
                <li key={e}>• {e}</li>
              ))}
            </ul>
          )}

          {errorServidor && (
            <div className="flex gap-3 rounded-xl bg-rosa-bg/50 p-4 text-sm text-rosa-text">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <div>{errorServidor}</div>
            </div>
          )}

          <div className="flex flex-col-reverse gap-3 border-t border-lasalle-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-slate-500">Reglas: 24 h de anticipación · 07:00–22:00 · máx. 8 h por solicitud.</p>
            <button type="submit" className="btn-primary" disabled={enviando}>
              <Send className="h-4 w-4" /> {enviando ? 'Enviando…' : 'Enviar solicitud'}
            </button>
          </div>
        </form>

        {/* Vista previa */}
        <div className="space-y-4 xl:sticky xl:top-24 xl:self-start">
          <div className="card overflow-hidden">
            <Visor3D espacioId={espacioId} resaltados={aforoReal} className="h-[300px] sm:h-[360px]" />
            <div className="p-5">
              <div className="text-sm font-bold text-lasalle-navy">{esp.nombre}</div>
              <p className="mt-0.5 text-xs text-slate-500">
                {esp.tipo === 'auditorio' ? 'Los asientos marcados en azul representan tu aforo estimado.' : 'Las personas representan tu aforo estimado.'}
              </p>
              <div className="mt-4">
                <Barra valor={aforoReal} max={esp.capacidad} etiqueta="Aforo" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
