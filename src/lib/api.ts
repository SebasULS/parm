const CLAVE = 'parmenia.sesion';

export const sesion = {
  get token(): string | null {
    try {
      return localStorage.getItem(CLAVE);
    } catch {
      return null;
    }
  },
  guardar(token: string) {
    try {
      localStorage.setItem(CLAVE, token);
    } catch {
      /* sin almacenamiento: la sesión dura lo que la pestaña */
    }
  },
  borrar() {
    try {
      localStorage.removeItem(CLAVE);
    } catch {
      /* nada */
    }
  },
};

export class ErrorApi extends Error {
  constructor(
    mensaje: string,
    public estado: number,
  ) {
    super(mensaje);
  }
}

/** Llama a la API de NestJS (por el proxy de Vite: /api → localhost:3000). */
export async function api<T>(ruta: string, opciones: { metodo?: string; cuerpo?: unknown } = {}): Promise<T> {
  const cabeceras: Record<string, string> = {};
  if (opciones.cuerpo !== undefined) cabeceras['Content-Type'] = 'application/json';
  const token = sesion.token;
  if (token) cabeceras.Authorization = `Bearer ${token}`;

  let res: Response;
  try {
    res = await fetch(`/api${ruta}`, {
      method: opciones.metodo || 'GET',
      headers: cabeceras,
      body: opciones.cuerpo !== undefined ? JSON.stringify(opciones.cuerpo) : undefined,
    });
  } catch {
    throw new ErrorApi('No hay conexión con el servidor.', 0);
  }

  const texto = await res.text();
  let datos: unknown = null;
  try {
    datos = texto ? JSON.parse(texto) : null;
  } catch {
    if (!res.ok) throw new ErrorApi('La API no responde. ¿Está corriendo "pnpm dev:api"?', res.status);
  }
  if (!res.ok) {
    const m = (datos as { message?: string | string[] } | null)?.message;
    throw new ErrorApi(Array.isArray(m) ? m.join(' ') : m || `Error ${res.status}`, res.status);
  }
  return datos as T;
}
