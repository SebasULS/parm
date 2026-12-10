/**
 * Crea la base de datos (si no existe), las tablas y las cuentas iniciales.
 *   pnpm db:setup        -> base de datos vacía, lista para usar
 *   pnpm db:demo         -> además agrega reservas de ejemplo (solo si no hay ninguna)
 * Se puede ejecutar varias veces sin perder datos.
 */
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const demo = process.argv.includes('--demo');
const base = {
  host: process.env.DB_HOST || 'localhost',
  port: Number(process.env.DB_PORT || 5432),
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || '',
  ssl: process.env.DB_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
};
const nombreBd = (process.env.DB_NAME || 'parmenia').replace(/[^a-zA-Z0-9_]/g, '');

const ESPACIOS = [
  ['ludolfo', 'Auditorio Hno. Ludolfo Ojeda y Ojeda', 'Auditorio Ludolfo', 70],
  ['benito', 'Auditorio Hno. Benito Campos del Río', 'Auditorio Benito', 100],
  ['area-verde', 'Área Verde de la Universidad', 'Área Verde', 300],
];

// Equipamiento inicial (luego se administra desde "Otros → Equipamiento")
const EQUIPOS = {
  ludolfo: ['Proyector', 'Sistema de sonido', 'Micrófono'],
  benito: ['Proyector', 'Sistema de sonido', 'Micrófonos (2)', 'Iluminación escénica', 'Transmisión en vivo'],
  'area-verde': ['Toldos', 'Mesas', 'Sillas', 'Punto eléctrico', 'Sonido portátil'],
};

const pad = (n) => String(n).padStart(2, '0');
const isoDia = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const enDias = (n) => {
  const d = new Date();
  d.setDate(d.getDate() + n);
  return isoDia(d);
};

async function main() {
  // 1) Base de datos
  const admin = new Client({ ...base, database: 'postgres' });
  await admin.connect();
  const existe = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [nombreBd]);
  if (!existe.rowCount) {
    await admin.query(`CREATE DATABASE "${nombreBd}"`);
    console.log(`✔ Base de datos "${nombreBd}" creada`);
  } else {
    console.log(`✔ Base de datos "${nombreBd}" ya existía`);
  }
  await admin.end();

  // 2) Tablas
  const db = new Client({ ...base, database: nombreBd });
  await db.connect();
  await db.query(fs.readFileSync(path.join(__dirname, '..', 'sql', 'schema.sql'), 'utf8'));
  console.log('✔ Tablas listas (espacios, usuarios, reservas)');

  // 3) Espacios
  for (const [id, nombre, corto, capacidad] of ESPACIOS) {
    await db.query(
      `INSERT INTO espacios (id, nombre, corto, capacidad) VALUES ($1, $2, $3, $4)
       ON CONFLICT (id) DO UPDATE SET nombre = EXCLUDED.nombre, corto = EXCLUDED.corto, capacidad = EXCLUDED.capacidad`,
      [id, nombre, corto, capacidad],
    );
  }
  console.log('✔ Espacios: Ludolfo (70), Benito (100), Área Verde (300)');

  for (const [espacio, lista] of Object.entries(EQUIPOS)) {
    const ya = await db.query('SELECT 1 FROM equipos WHERE espacio_id = $1 LIMIT 1', [espacio]);
    if (ya.rowCount) continue;
    for (const nombre of lista) {
      await db.query('INSERT INTO equipos (espacio_id, nombre) VALUES ($1, $2) ON CONFLICT DO NOTHING', [espacio, nombre]);
    }
  }
  console.log('✔ Equipamiento por espacio');

  // 4) Cuentas
  const autoridades = (process.env.AUTORIDADES || 'pdelgadoc@ulasalle.edu.pe')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  const hashAdmin = process.env.ADMIN_PASSWORD ? await bcrypt.hash(process.env.ADMIN_PASSWORD, 10) : null;
  for (const email of autoridades) {
    const nombre = email === 'pdelgadoc@ulasalle.edu.pe' ? 'Piero Adrian Delgado Chipana' : email.split('@')[0];
    await db.query(
      `INSERT INTO usuarios (email, nombre, rol, tipo, password_hash) VALUES ($1, $2, 'autoridad', 'Administrativo', $3)
       ON CONFLICT (email) DO UPDATE SET rol = 'autoridad', password_hash = COALESCE(usuarios.password_hash, EXCLUDED.password_hash)`,
      [email, nombre, hashAdmin],
    );
    console.log(`✔ Autoridad: ${email}${hashAdmin ? ' (también puede entrar con ADMIN_PASSWORD)' : ''}`);
  }

  const emailPrueba = (process.env.PRUEBA_EMAIL || 'solicitante.prueba@ulasalle.edu.pe').toLowerCase();
  const passPrueba = process.env.PRUEBA_PASSWORD || 'Prueba2026*';
  await db.query(
    `INSERT INTO usuarios (email, nombre, rol, tipo, password_hash) VALUES ($1, 'Solicitante de Prueba', 'solicitante', 'Alumno', $2)
     ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [emailPrueba, await bcrypt.hash(passPrueba, 10)],
  );
  console.log(`✔ Cuenta de prueba (nivel bajo): ${emailPrueba} / ${passPrueba}`);

  // 5) Datos de ejemplo
  if (demo) {
    const { rows } = await db.query('SELECT count(*)::int AS n FROM reservas');
    if (rows[0].n > 0) {
      console.log('• Ya hay reservas: no se agregan datos de ejemplo');
    } else {
      const uPrueba = (await db.query('SELECT id FROM usuarios WHERE email = $1', [emailPrueba])).rows[0].id;
      const uAdmin = (await db.query('SELECT id FROM usuarios WHERE email = $1', [autoridades[0]])).rows[0].id;
      const ejemplos = [
        ['ludolfo', 'Taller de Git y GitHub', 'Taller', 'Docente', 0, '08:00', '10:00', 40, '{Proyector}', 'aprobada'],
        ['benito', 'Conferencia: IA en la industria', 'Conferencia', 'Docente', 0, '09:00', '11:00', 95, '{Proyector,"Micrófonos (2)"}', 'aprobada'],
        ['area-verde', 'Feria de emprendimiento Parmenia', 'Feria', 'Administrativo', 0, '10:00', '14:00', 180, '{Toldos,Mesas}', 'aprobada'],
        ['ludolfo', 'Ponencia de investigación', 'Ponencia', 'Administrativo', 2, '11:00', '13:00', 60, '{Proyector,Micrófono}', 'pendiente'],
        ['benito', 'Seminario de ciberseguridad', 'Conferencia', 'Administrativo', 3, '14:00', '17:00', 90, '{Proyector}', 'aprobada'],
        ['area-verde', 'Feria gastronómica', 'Feria', 'Alumno', 3, '12:00', '15:00', 200, '{Toldos,Mesas,"Punto eléctrico"}', 'pendiente'],
      ];
      for (const [esp, titulo, tipo, rol, dias, ini, fin, aforo, equipos, estado] of ejemplos) {
        await db.query(
          `INSERT INTO reservas (espacio_id, usuario_id, titulo, tipo, rol_solicitante, fecha, inicio, fin, aforo, equipamiento, estado, revisado_por, revisado_en)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, CASE WHEN $11 = 'aprobada' THEN now() END)`,
          [esp, uPrueba, titulo, tipo, rol, enDias(dias), ini, fin, aforo, equipos, estado, estado === 'aprobada' ? uAdmin : null],
        );
      }
      console.log(`✔ ${ejemplos.length} reservas de ejemplo agregadas`);
    }
  }

  await db.end();
  console.log('\nListo. Inicia la API con:  pnpm dev:api   (desde la carpeta del proyecto)');
}

main().catch((e) => {
  console.error('\n✖ Error:', e.message);
  if (e.code === '28P01') console.error('  → Usuario o contraseña de PostgreSQL incorrectos. Revisa DB_USER y DB_PASSWORD en server/.env');
  if (e.code === 'ECONNREFUSED') console.error('  → No hay conexión con PostgreSQL. ¿Está iniciado el servicio? Revisa DB_HOST y DB_PORT');
  if (e.code === '42501') console.error('  → El usuario de PostgreSQL no tiene permisos para crear la base de datos o la extensión btree_gist. Usa el usuario "postgres".');
  process.exit(1);
});
