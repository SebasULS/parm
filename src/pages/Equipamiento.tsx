import { Building2, Plus, Trees, X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Confirmar, Encabezado } from '../components/ui';
import { ESPACIOS } from '../data';
import { api } from '../lib/api';
import type { Equipo, Espacio } from '../types';

interface Props {
  equipos: Equipo[];
  onCambio: () => Promise<void>;
  onError: (e: unknown) => void;
  onAviso: (m: string) => void;
}

export default function Equipamiento({ equipos, onCambio, onError, onAviso }: Props) {
  const [aQuitar, setAQuitar] = useState<Equipo | null>(null);
  const [quitando, setQuitando] = useState(false);

  const quitar = async () => {
    if (!aQuitar) return;
    setQuitando(true);
    try {
      await api(`/equipamiento/${aQuitar.id}`, { metodo: 'DELETE' });
      await onCambio();
      onAviso(`«${aQuitar.nombre}» se quitó del equipamiento.`);
    } catch (e) {
      onError(e);
    } finally {
      setQuitando(false);
      setAQuitar(null);
    }
  };

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="Equipamiento"
        subtitulo="Lo que los solicitantes pueden pedir en cada espacio. Los cambios aparecen al instante en el formulario de solicitud."
      />

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {ESPACIOS.map((esp) => (
          <TarjetaEspacio
            key={esp.id}
            espacio={esp}
            equipos={equipos.filter((e) => e.espacioId === esp.id)}
            onQuitar={setAQuitar}
            onCambio={onCambio}
            onError={onError}
            onAviso={onAviso}
          />
        ))}
      </div>

      <Confirmar
        abierto={aQuitar !== null}
        peligro
        titulo="¿Estás seguro de quitar este equipo?"
        mensaje={
          aQuitar && (
            <>
              <b className="text-lasalle-navy">«{aQuitar.nombre}»</b> ya no se podrá pedir en{' '}
              {ESPACIOS.find((e) => e.id === aQuitar.espacioId)?.corto}. Las reservas que ya lo pidieron lo conservan.
            </>
          )
        }
        textoConfirmar="Sí, quitar"
        textoVolver="No, mantener"
        cargando={quitando}
        onConfirmar={quitar}
        onCerrar={() => setAQuitar(null)}
      />
    </div>
  );
}

function TarjetaEspacio({
  espacio,
  equipos,
  onQuitar,
  onCambio,
  onError,
  onAviso,
}: {
  espacio: Espacio;
  equipos: Equipo[];
  onQuitar: (e: Equipo) => void;
  onCambio: () => Promise<void>;
  onError: (e: unknown) => void;
  onAviso: (m: string) => void;
}) {
  const [nombre, setNombre] = useState('');
  const [guardando, setGuardando] = useState(false);
  const Icono = espacio.tipo === 'exterior' ? Trees : Building2;

  const agregar = async (ev: FormEvent) => {
    ev.preventDefault();
    const limpio = nombre.trim();
    if (!limpio) return;
    setGuardando(true);
    try {
      await api('/equipamiento', { metodo: 'POST', cuerpo: { espacioId: espacio.id, nombre: limpio } });
      await onCambio();
      setNombre('');
      onAviso(`«${limpio}» se agregó a ${espacio.corto}.`);
    } catch (e) {
      onError(e);
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="card flex flex-col overflow-hidden">
      <div className="flex items-center gap-3 bg-lasalle-navy px-5 py-4 text-white">
        <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10">
          <Icono className="h-5 w-5" />
        </div>
        <div className="min-w-0">
          <div className="truncate font-bold">{espacio.corto}</div>
          <div className="text-xs text-white/70">
            {equipos.length} {equipos.length === 1 ? 'equipo' : 'equipos'} · {espacio.capacidad} personas
          </div>
        </div>
      </div>

      <div className="flex-1 p-5">
        {equipos.length === 0 ? (
          <p className="text-sm text-slate-400">Aún no hay equipamiento registrado.</p>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {equipos.map((eq) => (
              <li
                key={eq.id}
                className="flex items-center gap-1 rounded-full border border-lasalle-line bg-lasalle-sky/50 py-1 pl-3.5 pr-1 text-xs text-lasalle-navy"
              >
                {eq.nombre}
                <button
                  onClick={() => onQuitar(eq)}
                  className="grid h-5 w-5 place-items-center rounded-full text-slate-400 transition hover:bg-rosa-bg hover:text-rosa-text"
                  aria-label={`Quitar ${eq.nombre}`}
                  title="Quitar"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <form onSubmit={agregar} className="flex gap-2 border-t border-lasalle-line bg-fondo p-4">
        <input
          className="input"
          placeholder="Nuevo equipo, p. ej. Pizarra"
          maxLength={60}
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
        />
        <button className="btn-navy shrink-0" disabled={!nombre.trim() || guardando}>
          <Plus className="h-4 w-4" /> {guardando ? '…' : 'Agregar'}
        </button>
      </form>
    </div>
  );
}
