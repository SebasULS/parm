import 'dotenv/config';

// Todas las fechas y horas del sistema son de Arequipa / Lima.
process.env.TZ = process.env.TZ || 'America/Lima';

const lista = (v: string | undefined, def: string) =>
  (v || def)
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);

export const CONFIG = {
  puerto: Number(process.env.PORT || 3000),
  frontUrl: (process.env.FRONT_URL || 'http://localhost:5180').replace(/\/$/, ''),
  db: {
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'postgres',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'parmenia',
    // Supabase y otras bases en la nube exigen conexión cifrada (DB_SSL=true)
    ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
  },
  jwtSecret: process.env.JWT_SECRET || 'cambia-esto-por-una-frase-larga-y-secreta',
  dominio: (process.env.DOMINIO_PERMITIDO || 'ulasalle.edu.pe').toLowerCase(),
  autoridades: lista(process.env.AUTORIDADES, 'pdelgadoc@ulasalle.edu.pe'),
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  correo: {
    driver: (process.env.MAIL_DRIVER || 'consola') as 'consola' | 'smtp' | 'apps-script',
    remitente: process.env.MAIL_REMITENTE || 'Reserva de Espacios - Universidad La Salle',
    appsScriptUrl: process.env.APPS_SCRIPT_URL || '',
    appsScriptSecreto: process.env.APPS_SCRIPT_SECRETO || '',
    smtp: {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || 465),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
    },
  },
  // Hoja de cálculo con las respuestas del formulario de asistencia
  asistenciaUrl: process.env.ASISTENCIA_URL || '',
  formulario: {
    url: process.env.FORM_URL || '',
    entradaEvento: process.env.FORM_ENTRY_EVENTO || '',
  },
};

export const ROLES = ['solicitante', 'autoridad'] as const;
export type RolSistema = (typeof ROLES)[number];
export const TIPOS_USUARIO = ['Alumno', 'Docente', 'Administrativo'] as const;
