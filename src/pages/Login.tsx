import { Building2, KeyRound, ShieldCheck, Trees } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import logoUls from '../assets/logo-uls.svg';
import { api } from '../lib/api';
import type { Usuario } from '../types';

interface Sesion {
  token: string;
  usuario: Usuario;
}

interface GoogleId {
  accounts: {
    id: {
      initialize: (o: { client_id: string; callback: (r: { credential: string }) => void; hd?: string; ux_mode?: string }) => void;
      renderButton: (el: HTMLElement, o: Record<string, unknown>) => void;
    };
  };
}

function cargarScriptGoogle(): Promise<GoogleId> {
  const w = window as unknown as { google?: GoogleId };
  if (w.google?.accounts) return Promise.resolve(w.google);
  return new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (w.google ? ok(w.google) : mal(new Error('Google no cargó')));
    s.onerror = () => mal(new Error('No se pudo cargar el botón de Google'));
    document.head.appendChild(s);
  });
}

export default function Login({ onEntrar }: { onEntrar: (token: string, u: Usuario) => void }) {
  const botonGoogle = useRef<HTMLDivElement>(null);
  const [dominio, setDominio] = useState('ulasalle.edu.pe');
  const [googleListo, setGoogleListo] = useState<boolean | null>(null);
  const [email, setEmail] = useState('');
  const [clave, setClave] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    let vivo = true;
    api<{ googleClientId: string; dominio: string }>('/auth/config')
      .then(async (cfg) => {
        if (!vivo) return;
        setDominio(cfg.dominio);
        if (!cfg.googleClientId) {
          setGoogleListo(false);
          return;
        }
        const google = await cargarScriptGoogle();
        if (!vivo || !botonGoogle.current) return;
        google.accounts.id.initialize({
          client_id: cfg.googleClientId,
          hd: cfg.dominio,
          callback: async ({ credential }) => {
            setError(null);
            try {
              const s = await api<Sesion>('/auth/google', { metodo: 'POST', cuerpo: { credential } });
              onEntrar(s.token, s.usuario);
            } catch (e) {
              setError((e as Error).message);
            }
          },
        });
        google.accounts.id.renderButton(botonGoogle.current, {
          theme: 'outline',
          size: 'large',
          shape: 'pill',
          text: 'signin_with',
          locale: 'es',
          width: 300,
        });
        setGoogleListo(true);
      })
      .catch((e) => {
        if (vivo) {
          setGoogleListo(false);
          setError((e as Error).message);
        }
      });
    return () => {
      vivo = false;
    };
  }, [onEntrar]);

  const entrar = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      const s = await api<Sesion>('/auth/login', { metodo: 'POST', cuerpo: { email, password: clave } });
      onEntrar(s.token, s.usuario);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      {/* Lado institucional */}
      <div className="relative hidden overflow-hidden bg-lasalle-navy p-12 text-white lg:flex lg:flex-col">
        <img src={logoUls} alt="Universidad La Salle" className="h-12 w-auto self-start brightness-0 invert" draggable={false} />
        <div className="mt-auto max-w-md">
          <p className="text-sm font-medium uppercase tracking-[0.2em] text-sky-300">Reserva de Espacios</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight">Reserva los auditorios y el área verde en minutos.</h1>
          <p className="mt-4 text-white/75">Disponibilidad en tiempo real, sin correos de ida y vuelta y sin cruces de horario.</p>
          <div className="mt-8 grid gap-3 text-sm">
            {[
              [Building2, 'Auditorio Hno. Ludolfo Ojeda y Ojeda · 70 personas'],
              [Building2, 'Auditorio Hno. Benito Campos del Río · 100 personas'],
              [Trees, 'Área Verde de la Universidad'],
            ].map(([Icono, t]) => {
              const I = Icono as typeof Building2;
              return (
                <div key={t as string} className="flex items-center gap-3 rounded-xl bg-white/10 px-4 py-3">
                  <I className="h-5 w-5 text-sky-300" /> {t as string}
                </div>
              );
            })}
          </div>
        </div>
        <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-lasalle-blue/30 blur-3xl" />
      </div>

      {/* Formulario */}
      <div className="flex items-center justify-center bg-fondo p-6">
        <div className="card w-full max-w-md p-8 animar-entrada">
          <img src={logoUls} alt="Universidad La Salle" className="mb-6 h-10 w-auto lg:hidden" draggable={false} />
          <h2 className="text-2xl font-bold text-lasalle-navy">Iniciar sesión</h2>
          <p className="mt-1 text-sm text-slate-500">
            Ingresa con tu cuenta institucional <b>@{dominio}</b>.
          </p>

          <div className="mt-6 flex min-h-[44px] justify-center">
            <div ref={botonGoogle} />
            {googleListo === false && (
              <p className="rounded-xl bg-lasalle-sky/60 px-4 py-3 text-xs text-lasalle-navy">
                El acceso con Google aún no está configurado. Usa tu correo y contraseña.
              </p>
            )}
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-slate-400">
            <span className="h-px flex-1 bg-lasalle-line" /> o con contraseña <span className="h-px flex-1 bg-lasalle-line" />
          </div>

          <form onSubmit={entrar} className="space-y-4">
            <div>
              <label className="label" htmlFor="correo">Correo institucional</label>
              <input
                id="correo"
                type="email"
                autoComplete="username"
                className="input"
                placeholder={`usuario@${dominio}`}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div>
              <label className="label" htmlFor="clave">Contraseña</label>
              <input
                id="clave"
                type="password"
                autoComplete="current-password"
                className="input"
                value={clave}
                onChange={(e) => setClave(e.target.value)}
                required
              />
            </div>
            {error && <div className="rounded-xl bg-rosa-bg/50 px-4 py-3 text-sm text-rosa-text">{error}</div>}
            <button type="submit" className="btn-navy w-full" disabled={enviando}>
              <KeyRound className="h-4 w-4" /> {enviando ? 'Ingresando…' : 'Ingresar'}
            </button>
          </form>

          <p className="mt-6 flex items-start gap-2 text-[11px] leading-relaxed text-slate-400">
            <ShieldCheck className="h-4 w-4 shrink-0" />
            Solo se permiten cuentas de la Universidad La Salle. Tus datos se tratan según la Ley N° 29733 de Protección de Datos Personales.
          </p>
        </div>
      </div>
    </div>
  );
}
