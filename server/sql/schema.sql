-- Esquema de Reserva de Espacios La Salle. Se puede ejecutar varias veces.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS espacios (
  id          TEXT PRIMARY KEY,
  nombre      TEXT NOT NULL,
  corto       TEXT NOT NULL,
  capacidad   INT  NOT NULL CHECK (capacidad > 0)
);

CREATE TABLE IF NOT EXISTS usuarios (
  id             SERIAL PRIMARY KEY,
  email          TEXT NOT NULL UNIQUE CHECK (email = lower(email) AND email LIKE '%@ulasalle.edu.pe'),
  nombre         TEXT NOT NULL,
  rol            TEXT NOT NULL DEFAULT 'solicitante' CHECK (rol IN ('solicitante', 'autoridad')),
  tipo           TEXT NOT NULL DEFAULT 'Alumno' CHECK (tipo IN ('Alumno', 'Docente', 'Administrativo')),
  password_hash  TEXT,
  foto           TEXT,
  creado_en      TIMESTAMPTZ NOT NULL DEFAULT now(),
  ultimo_acceso  TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS reservas (
  id                    SERIAL PRIMARY KEY,
  espacio_id            TEXT NOT NULL REFERENCES espacios(id),
  usuario_id            INT  NOT NULL REFERENCES usuarios(id),
  titulo                TEXT NOT NULL,
  tipo                  TEXT NOT NULL,
  rol_solicitante       TEXT NOT NULL,
  fecha                 DATE NOT NULL,
  inicio                TIME NOT NULL,
  fin                   TIME NOT NULL,
  aforo                 INT  NOT NULL CHECK (aforo > 0),
  equipamiento          TEXT[] NOT NULL DEFAULT '{}',
  descripcion           TEXT,
  estado                TEXT NOT NULL DEFAULT 'pendiente'
                        CHECK (estado IN ('pendiente', 'aprobada', 'rechazada', 'cancelada')),
  motivo                TEXT,
  revisado_por          INT REFERENCES usuarios(id),
  revisado_en           TIMESTAMPTZ,
  recordatorio_enviado  BOOLEAN NOT NULL DEFAULT false,
  creado_en             TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (fin > inicio),
  -- La base de datos impide que existan dos reservas APROBADAS que se crucen en el mismo espacio
  CONSTRAINT sin_cruces EXCLUDE USING gist (
    espacio_id WITH =,
    tsrange(fecha + inicio, fecha + fin) WITH &&
  ) WHERE (estado = 'aprobada')
);

CREATE INDEX IF NOT EXISTS reservas_fecha_idx   ON reservas (fecha);
CREATE INDEX IF NOT EXISTS reservas_usuario_idx ON reservas (usuario_id);
CREATE INDEX IF NOT EXISTS reservas_estado_idx  ON reservas (estado);

-- Historial de cada solicitud (para el reporte individual)
CREATE TABLE IF NOT EXISTS reserva_eventos (
  id          SERIAL PRIMARY KEY,
  reserva_id  INT  NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  tipo        TEXT NOT NULL CHECK (tipo IN ('creada', 'aprobada', 'rechazada', 'cancelada', 'correo', 'recordatorio')),
  usuario_id  INT  REFERENCES usuarios(id),
  detalle     TEXT,
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS reserva_eventos_reserva_idx ON reserva_eventos (reserva_id, creado_en);

-- Completa el historial de reservas que ya existían antes de esta tabla
INSERT INTO reserva_eventos (reserva_id, tipo, usuario_id, creado_en)
SELECT r.id, 'creada', r.usuario_id, r.creado_en FROM reservas r
 WHERE NOT EXISTS (SELECT 1 FROM reserva_eventos e WHERE e.reserva_id = r.id AND e.tipo = 'creada');

INSERT INTO reserva_eventos (reserva_id, tipo, usuario_id, detalle, creado_en)
SELECT r.id, r.estado, r.revisado_por, r.motivo, r.revisado_en FROM reservas r
 WHERE r.estado IN ('aprobada', 'rechazada') AND r.revisado_en IS NOT NULL
   AND NOT EXISTS (SELECT 1 FROM reserva_eventos e WHERE e.reserva_id = r.id AND e.tipo = r.estado);

-- Equipamiento que se puede pedir en cada espacio (lo administra la autoridad)
CREATE TABLE IF NOT EXISTS equipos (
  id          SERIAL PRIMARY KEY,
  espacio_id  TEXT NOT NULL REFERENCES espacios(id),
  nombre      TEXT NOT NULL CHECK (length(btrim(nombre)) BETWEEN 1 AND 60),
  creado_en   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (espacio_id, nombre)
);
