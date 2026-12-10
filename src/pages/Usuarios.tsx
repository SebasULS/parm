import { Search, ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Encabezado } from '../components/ui';
import { api } from '../lib/api';
import type { Rol, RolSistema, Usuario } from '../types';

interface Fila extends Usuario {
  creadoEn: string;
  ultimoAcceso: string | null;
  tieneClave: boolean;
  reservas: number;
}

interface Props {
  yo: Usuario;
  onError: (e: unknown) => void;
  onAviso: (m: string) => void;
}

export default function Usuarios({ yo, onError, onAviso }: Props) {
  const [lista, setLista] = useState<Fila[] | null>(null);
  const [busqueda, setBusqueda] = useState('');

  useEffect(() => {
    api<Fila[]>('/usuarios').then(setLista).catch(onError);
  }, [onError]);

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLowerCase();
    return (lista || []).filter((u) => !q || u.nombre.toLowerCase().includes(q) || u.email.includes(q));
  }, [lista, busqueda]);

  const cambiar = async (u: Fila, cambios: { rol?: RolSistema; tipo?: Rol }) => {
    try {
      const nuevo = await api<Usuario>(`/usuarios/${u.id}`, { metodo: 'PATCH', cuerpo: cambios });
      setLista((l) => l?.map((x) => (x.id === u.id ? { ...x, ...nuevo } : x)) || null);
      if (cambios.rol) onAviso(cambios.rol === 'autoridad' ? `${u.nombre} ahora es autoridad.` : `${u.nombre} ahora es solicitante.`);
    } catch (e) {
      onError(e);
    }
  };

  return (
    <div className="animar-entrada">
      <Encabezado
        titulo="Usuarios y permisos"
        subtitulo="Cada persona que ingresa con su cuenta @ulasalle.edu.pe aparece aquí. Las autoridades pueden aprobar reservas y dar permisos."
      />

      <div className="relative mt-6 max-w-sm">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input className="input pl-9" placeholder="Buscar por nombre o correo" value={busqueda} onChange={(e) => setBusqueda(e.target.value)} />
      </div>

      <div className="card mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-sm">
          <thead>
            <tr className="border-b border-lasalle-line text-left text-xs uppercase tracking-wide text-slate-500">
              <th className="px-5 py-3 font-medium">Usuario</th>
              <th className="px-3 py-3 font-medium">Tipo</th>
              <th className="px-3 py-3 font-medium">Permiso</th>
              <th className="px-3 py-3 font-medium">Reservas</th>
              <th className="px-5 py-3 font-medium">Último acceso</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-lasalle-line">
            {lista === null && (
              <tr>
                <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                  Cargando…
                </td>
              </tr>
            )}
            {filtrados.map((u) => (
              <tr key={u.id} className="hover:bg-fondo">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    {u.foto ? (
                      <img src={u.foto} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
                    ) : (
                      <div className="grid h-8 w-8 place-items-center rounded-full bg-lasalle-sky text-xs font-bold text-lasalle-navy">
                        {u.nombre[0]?.toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-medium text-lasalle-navy">
                        {u.nombre} {u.id === yo.id && <span className="text-xs font-normal text-slate-400">(tú)</span>}
                      </div>
                      <div className="truncate text-xs text-slate-500">{u.email}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">
                  <select className="input w-auto py-1.5" value={u.tipo} onChange={(e) => cambiar(u, { tipo: e.target.value as Rol })}>
                    <option>Alumno</option>
                    <option>Docente</option>
                    <option>Administrativo</option>
                  </select>
                </td>
                <td className="px-3 py-3">
                  <div className="flex items-center gap-2">
                    {u.rol === 'autoridad' && <ShieldCheck className="h-4 w-4 text-lasalle-navy" />}
                    <select
                      className="input w-auto py-1.5"
                      value={u.rol}
                      disabled={u.id === yo.id}
                      title={u.id === yo.id ? 'No puedes quitarte tus propios permisos' : undefined}
                      onChange={(e) => cambiar(u, { rol: e.target.value as RolSistema })}
                    >
                      <option value="solicitante">Solicitante</option>
                      <option value="autoridad">Autoridad</option>
                    </select>
                  </div>
                </td>
                <td className="px-3 py-3 text-slate-600">{u.reservas}</td>
                <td className="px-5 py-3 text-xs text-slate-500">
                  {u.ultimoAcceso ? new Date(u.ultimoAcceso).toLocaleString('es-PE', { dateStyle: 'medium', timeStyle: 'short' }) : 'Nunca'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
