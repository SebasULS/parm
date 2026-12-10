import { CalendarX, Clock, Tag, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Confirmar, Encabezado, Pastilla } from '../components/ui';
import { espacioPorId } from '../data';
import { api } from '../lib/api';
import { fechaCorta, fechaHora } from '../lib/fechas';
import type { Reserva } from '../types';

interface Props {
  version: number;
  onError: (e: unknown) => void;
  onAviso: (m: string) => void;
}

export default function MisReservas({ version, onError, onAviso }: Props) {
  const [lista, setLista] = useState<Reserva[] | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [aCancelar, setACancelar] = useState<Reserva | null>(null);

  useEffect(() => {
    api<Reserva[]>('/reservas/mias').then(setLista).catch(onError);
  }, [version, onError]);

  const cancelar = async (r: Reserva) => {
    setOcupado(r.id);
    try {
      await api(`/reservas/${r.id}/cancelar`, { metodo: 'PATCH' });
      onAviso(`Reserva ${r.codigo} cancelada.`);
      setLista(await api<Reserva[]>('/reservas/mias'));
    } catch (e) {
      onError(e);
    } finally {
      setOcupado(null);
      setACancelar(null);
    }
  };

  return (
    <div className="animar-entrada">
      <Encabezado titulo="Mis reservas" subtitulo="Tus solicitudes y su estado. Puedes cancelar hasta 24 horas antes del inicio." />

      <div className="mt-6 space-y-3">
        {lista === null && <div className="card p-8 text-center text-sm text-slate-400">Cargando…</div>}
        {lista?.length === 0 && <div className="card p-8 text-center text-sm text-slate-500">Aún no tienes solicitudes.</div>}
        {lista?.map((r) => {
          const horas = (fechaHora(r.fecha, r.inicio).getTime() - Date.now()) / 36e5;
          const cancelable = (r.estado === 'pendiente' || r.estado === 'aprobada') && horas >= 24;
          return (
            <div key={r.id} className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-xl bg-lasalle-sky text-center leading-tight text-lasalle-navy">
                <span className="text-[10px] uppercase">{fechaCorta(r.fecha).split(' ')[1]}</span>
                <span className="text-lg font-bold">{r.fecha.slice(8)}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-medium text-lasalle-blue">{r.codigo}</span>
                  <Pastilla estado={r.estado} />
                </div>
                <div className="mt-1 truncate font-bold text-lasalle-navy">{r.titulo}</div>
                <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-600">
                  <span>{espacioPorId(r.espacioId).corto}</span>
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
                {r.estado === 'rechazada' && r.motivo && <div className="mt-2 text-xs text-rosa-text">Motivo: {r.motivo}</div>}
                {r.estado === 'aprobada' && (
                  <div className="mt-2 text-xs text-verde-text">El código QR de asistencia se envió a tu correo.</div>
                )}
              </div>
              {cancelable && (
                <button
                  className="btn border border-rosa-bg bg-white text-rosa-text hover:bg-rosa-bg/30"
                  disabled={ocupado === r.id}
                  onClick={() => setACancelar(r)}
                >
                  <CalendarX className="h-4 w-4" /> {ocupado === r.id ? 'Cancelando…' : 'Cancelar'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      <Confirmar
        abierto={aCancelar !== null}
        peligro
        titulo="¿Estás seguro de cancelar esta reserva?"
        mensaje={
          aCancelar && (
            <>
              Se cancelará <b className="text-lasalle-navy">«{aCancelar.titulo}»</b> ({aCancelar.codigo}) del{' '}
              {aCancelar.fecha.split('-').reverse().join('/')}, de {aCancelar.inicio} a {aCancelar.fin}. El horario quedará
              libre para otros y no se puede deshacer.
            </>
          )
        }
        textoConfirmar="Sí, cancelar reserva"
        textoVolver="No, mantener"
        cargando={aCancelar !== null && ocupado === aCancelar.id}
        onConfirmar={() => aCancelar && cancelar(aCancelar)}
        onCerrar={() => setACancelar(null)}
      />
    </div>
  );
}
