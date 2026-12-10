<<<<<<< HEAD
# Parmenia · Reserva de Espacios — Prototipo

> **Ya tiene backend:** API NestJS + PostgreSQL, login con cuentas @ulasalle.edu.pe, roles, correos con QR y reportes.
> Cómo instalarlo y arrancarlo: [INSTALACION.md](INSTALACION.md).

Prototipo web, responsivo y con vistas 3D, para digitalizar la reserva de los espacios de eventos de la
**Universidad La Salle (Arequipa)**. Es la propuesta para el **Parmenia Open Challenge 2026**.

> Estado: **funcional**. Front (React + Vite) y API (NestJS + PostgreSQL) con login institucional, roles,
> tiempo real, correos con QR de asistencia, reportes y exportación a Excel.

---

## Cómo ejecutarlo

Requisitos: **Node.js 20.19 o superior**, **pnpm 10 o superior** (`npm install -g pnpm@latest`) y **PostgreSQL**.
Guía completa (base de datos, `.env`, Google, correos, despliegue): [INSTALACION.md](INSTALACION.md).

```bash
pnpm install
cp server/.env.example server/.env   # y completa DB_PASSWORD, JWT_SECRET...
pnpm db:setup                        # crea la base de datos (pnpm db:demo: con reservas de ejemplo)
pnpm dev:api                         # terminal 1: API en http://localhost:3000/api
pnpm dev                             # terminal 2: front en http://localhost:5180
```

Versión de producción (un solo servicio en http://localhost:3000): `pnpm build:prod` y luego `pnpm start`.

Otros comandos:

| Comando | Qué hace |
|---|---|
| `pnpm build` | Revisa los tipos y genera `dist/` para producción |
| `pnpm preview` | Sirve la versión de producción en local |
| `pnpm typecheck` | Solo revisa los tipos de TypeScript |

---

## Qué incluye

| Pantalla | Qué muestra |
|---|---|
| **Inicio** | Visor 3D de los 3 espacios (girar, acercar), estado *Disponible/Ocupado ahora*, ficha del espacio, reservas de hoy y una línea de tiempo con los 3 espacios |
| **Disponibilidad** | Selector de día (semana o calendario), línea de tiempo 07:00–22:00 con reservas aprobadas y pendientes, marcador de la hora actual y tarjetas de las reservas del día |
| **Solicitar reserva** | Formulario: espacio, evento, tipo, rol, fecha, horario, aforo y equipamiento. **Avisa en vivo** si el horario está libre, si hay cola o si se cruza con una reserva aprobada. La vista 3D marca las butacas (o personas) según el aforo estimado |
| **Panel administrador** | Indicadores (pendientes, aprobadas hoy, % de ocupación), tarjetas para **aprobar o rechazar** (bloquea las que se cruzan) e historial |

### Los 3 espacios en 3D

Los modelos se generan por código con React Three Fiber, sin archivos `.glb`.

| Espacio | Capacidad | Modelo |
|---|---|---|
| Auditorio Hno. Ludolfo Ojeda y Ojeda | 70 | Sala larga en gradería: filas de 5 butacas rojas tipo cine (5 filas abajo y 9 arriba), descanso con la puerta entre ambos bloques, pasillos laterales, mesa del jurado, atril y pantalla abajo y ventana de proyección arriba |
| Auditorio Hno. Benito Campos del Río | 100 | Sala plana: 10 filas de 2 bloques de 5 sillas negras, pilares junto a las sillas que separan el pasillo, ventanas con cortinas rojas, puerta en la esquina del fondo y escenario elevado en una abertura de la pared, con las cortinas abiertas |
| Área Verde | 300 (referencial) | Patio rectangular: edificio de aulas con escalera en Y invertida (dos subidas laterales que se unen en un tramo al segundo piso, con 2 máquinas expendedoras debajo), 12 toldos a los costados, glorieta al fondo y comedor de techos escalonados en la esquina, pasillo con faroles, maceteros y bancas columpio detrás de los árboles, edificio de balcones de vidrio a la derecha y asistentes según el aforo |

> La capacidad del Área Verde no figura en las bases; 300 es un valor de referencia que se debe confirmar con la universidad.

---

## Sistema de diseño

El diseño sigue la **intranet del estudiante de La Salle** para que se sienta parte del mismo ecosistema:
barra superior azul marino, menú lateral con íconos de línea, títulos de sección con línea punteada,
estados en pastillas redondeadas y barra de progreso con perilla.

### Colores (`tailwind.config.js`)

| Token | Hex | Uso |
|---|---|---|
| `lasalle-navy` | `#1B4A6B` | Barra superior, títulos, botón secundario |
| `lasalle-navy2` | `#143A55` | Hover del azul marino |
| `lasalle-blue` | `#0A8FD8` | Acciones principales, butacas seleccionadas, reservas aprobadas |
| `lasalle-sky` | `#E3F2FD` | Ítem activo del menú, fondos suaves |
| `lasalle-line` | `#DDE6EE` | Bordes de tarjetas y campos |
| `fondo` | `#F5F8FB` | Fondo general |
| `tinta` | `#1E3A52` | Texto principal |
| `rosa.bg` / `rosa.text` | `#F8B4B4` / `#B03A2E` | Pendiente, ocupado, error |
| `verde.bg` / `verde.text` | `#C8F7A6` / `#2E7D32` | Aprobado, disponible, éxito |
| `celeste.bg` | `#BDE7FA` | Tarjetas de espacio libres (como las de calificaciones) |

### Tipografía

**Ubuntu** (Google Fonts) en pesos 300, 400, 500 y 700, con `system-ui` como respaldo.

| Elemento | Estilo |
|---|---|
| Título de página | 24 px, bold, `lasalle-navy` |
| Título de sección | 16 px, bold, con línea punteada a la derecha |
| Cuerpo | 14 px, regular |
| Etiquetas de formulario | 12 px, mayúsculas, gris |

### Componentes (`src/components/ui.tsx` e `index.css`)

- `.card`: tarjeta blanca, radio de 16 px, borde `lasalle-line` y sombra suave.
- `.btn-primary`, `.btn-navy`, `.btn-ghost`: botones principal, secundario y de contorno.
- `.input`, `.label`: campos con foco azul.
- `Pastilla`: estado *Aprobada / Pendiente / Rechazada*.
- `PastillaLibre`: *Disponible ahora / Ocupado ahora*, con punto animado.
- `Barra`: barra de aforo inspirada en *Desarrollo de carrera*.
- `TituloSeccion`: título con línea punteada.
- `Timeline`: línea de tiempo de los 3 espacios.
- `Visor3D`: carga la escena 3D bajo demanda (lazy).

### Responsivo

| Ancho | Comportamiento |
|---|---|
| < 1024 px | El menú lateral se oculta y se abre con ☰ como un cajón deslizable |
| < 640 px | Formularios y tarjetas en una sola columna; nombre y correo del usuario ocultos en la barra |
| Línea de tiempo | En pantallas pequeñas se desplaza en horizontal |
| ≥ 1280 px | El visor 3D y la ficha se muestran lado a lado; en *Solicitar*, la vista previa queda fija al hacer scroll |

---

## Reglas de negocio propuestas (`src/lib/reglas.ts`)

1. **Anticipación mínima:** 24 horas antes del inicio.
2. **Horario de atención:** 07:00 a 22:00.
3. **Duración:** mínimo 30 minutos y máximo 8 horas por solicitud.
4. **Aforo:** no puede superar la capacidad del espacio.
5. **Sin cruces:** no se puede pedir ni aprobar un horario que se cruce con una reserva **aprobada**.
6. **Cola:** si el horario se cruza solo con solicitudes **pendientes**, se permite enviar; el administrador decide por prioridad, y al aprobar una las demás quedan bloqueadas.

Dos reservas se cruzan si son del mismo espacio y la misma fecha, y `inicioA < finB && inicioB < finA`.

---

## Estructura

```
src/
├─ App.tsx              # navegación y estado global (reservas en memoria)
├─ types.ts             # Espacio, Reserva, estados
├─ data.ts              # los 3 espacios y reservas de ejemplo
├─ lib/
│  ├─ fechas.ts         # utilidades de fecha/hora
│  ├─ reglas.ts         # cruces y validaciones
│  └─ azar.ts           # aleatorio con semilla (escena 3D estable)
├─ components/          # Topbar, Sidebar, Timeline, Visor3D, ui
├─ pages/               # Inicio, Disponibilidad, Solicitar, Admin
└─ three/               # Scene3D, Auditorio, AreaVerde, comunes
```

## Tecnologías

| Capa | Tecnología |
|---|---|
| Front | React 18 + Vite 5 + TypeScript |
| Estilos | Tailwind CSS 3 |
| 3D | three.js + @react-three/fiber + @react-three/drei |
| Íconos | lucide-react |

---

## Hoja de ruta

| Fase | Pendiente |
|---|---|
| Backend | API en **NestJS** + **PostgreSQL**, con una restricción `EXCLUDE USING gist` sobre `tstzrange` por espacio para que la base de datos impida los cruces |
| Tiempo real | **Socket.IO** para que la disponibilidad se actualice sola en todos los navegadores |
| Login | Google con el correo institucional `@ulasalle.edu.pe` y roles (alumno, docente, administrativo, administrador) |
| Notificaciones | Correos al enviar, aprobar o rechazar, y recordatorio 24 h antes |
| Extras | Código QR de acceso por reserva, reportes de uso, vista de calendario mensual (FullCalendar) |
| Despliegue | Docker o dominio |
=======
# parm
Repositorio publico de Sebastian Castro
>>>>>>> 96ef5347daa7c1599570d02cc6061a037d195db2
