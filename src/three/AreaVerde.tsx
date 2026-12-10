import { useMemo } from 'react';
import { mulberry32 } from '../lib/azar';
import { Caja, Etiqueta, PersonaDePie, ROPA, type V3 } from './comunes';

/**
 * Área Verde. Patio rectangular y largo: en un lado corto está el edificio de
 * aulas con su escalera (donde se tomaron las fotos); en el otro lado corto, al
 * mismo nivel del césped, la glorieta y a su costado el comedor.
 * A la derecha, detrás de una fila de árboles, un pasillo con faroles, maceteros
 * y bancas columpio, y detrás el edificio alto de balcones de vidrio.
 * Los toldos van a los costados para no tapar la glorieta.
 */

const VERDES = ['#4E9F5B', '#5DB36A', '#3F8C4E', '#6CC07A'];
const COLORES_TOLDO = ['#1B4A6B', '#0A8FD8', '#F4F6F8'];
const AZUL_EDIF = '#1E5AA8';
const BLANCO = '#F2F2F0';
const BARANDA = '#2B5F86';

// Césped: el lado largo va de las escaleras (+Z) a la glorieta (-Z)
const X_MIN = -9;
const X_MAX = 9;
const Z_MIN = -16;
const Z_MAX = 14;

// Pasillo de la derecha
const X_PASILLO = X_MAX + 2.6;
const PASILLO_ANCHO = 2.6;

// Escalera del edificio de aulas (Y invertida)
const Y_PISO2 = 3.8;
const ESC_ABAJO = 7; // escalones de cada subida lateral
const PASO_ALTO_ABAJO = 0.3;
const Y_DESCANSO = ESC_ABAJO * PASO_ALTO_ABAJO; // donde se unen las dos subidas
const ESC_ARRIBA = 6; // escalones del tramo central
const PASO_PROF = 0.42;
const DESCANSO_ANCHO = 4;
const DESCANSO_PROF = 2.2;
const ARRIBA_ANCHO = 2.6;
const Z_DESCANSO_INI = Z_MAX + 0.8;
const Z_DESCANSO_FIN = Z_DESCANSO_INI + DESCANSO_PROF;
const Z_BALCON = Z_DESCANSO_FIN + ESC_ARRIBA * PASO_PROF; // borde del balcón del 2.º piso
const Z_EDIFICIO = Z_BALCON + 1.4; // fachada del edificio

/** Toldos a los costados, mirando al centro del patio. */
const Z_TOLDOS = [-7.6, -4.4, -1.2, 2, 5.2, 8.4];
const TOLDOS: { pos: V3; rot: number }[] = [
  ...Z_TOLDOS.map((z) => ({ pos: [X_MIN + 1.6, 0, z] as V3, rot: Math.PI / 2 })),
  ...Z_TOLDOS.map((z) => ({ pos: [X_MAX - 1.6, 0, z] as V3, rot: -Math.PI / 2 })),
];

const GLORIETA: V3 = [3, 0, -13];
// El comedor ocupa la esquina, alineado con los bordes del patio (recto, mirando al césped)
const COMEDOR: V3 = [X_MIN - 2.5, 0, Z_MIN - 2];

function Arbol({ position, escala, color }: { position: V3; escala: number; color: string }) {
  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 0.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 1.6, 8]} />
        <meshStandardMaterial color="#7A5532" roughness={1} />
      </mesh>
      <mesh position={[0, 2.1, 0]} castShadow>
        <icosahedronGeometry args={[1.05, 0]} />
        <meshStandardMaterial color={color} roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0.35, 2.75, 0.1]} castShadow>
        <icosahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color={color} roughness={0.9} flatShading />
      </mesh>
    </group>
  );
}

/** Toldo de feria. El mostrador mira hacia +Z en su sistema local. */
function Toldo({ position, color, rot = 0 }: { position: V3; color: string; rot?: number }) {
  const h = 2.1;
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {[
        [-0.9, -0.9],
        [0.9, -0.9],
        [-0.9, 0.9],
        [0.9, 0.9],
      ].map(([x, z], i) => (
        <mesh key={i} position={[x, h / 2, z]} castShadow>
          <cylinderGeometry args={[0.04, 0.04, h, 6]} />
          <meshStandardMaterial color="#DDE3E8" metalness={0.4} roughness={0.4} />
        </mesh>
      ))}
      <mesh position={[0, h + 0.4, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.45, 0.8, 4]} />
        <meshStandardMaterial color={color} roughness={0.6} flatShading />
      </mesh>
      <Caja position={[0, 0.75, 0.55]} size={[1.6, 0.06, 0.6]} color="#FFFFFF" />
      <Caja position={[0, 0.38, 0.55]} size={[1.5, 0.7, 0.04]} color={color} />
    </group>
  );
}

function Farol({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.05, 0.07, 3.8, 8]} />
        <meshStandardMaterial color="#2B5F86" />
      </mesh>
      <mesh position={[0, 3.95, 0]}>
        <sphereGeometry args={[0.22, 16, 16]} />
        <meshStandardMaterial color="#FFF6D8" emissive="#FFE7A0" emissiveIntensity={1} />
      </mesh>
    </group>
  );
}

/** Macetero blanco sobre patas rojas, como los del pasillo. */
function Macetero({ position }: { position: V3 }) {
  return (
    <group position={position}>
      {[-0.18, 0.18].map((x) => (
        <Caja key={x} position={[x, 0.25, 0]} size={[0.06, 0.5, 0.4]} color="#C8352E" />
      ))}
      <mesh position={[0, 0.65, 0]} castShadow>
        <cylinderGeometry args={[0.3, 0.22, 0.3, 10]} />
        <meshStandardMaterial color="#F1EEE8" />
      </mesh>
      <mesh position={[0, 0.95, 0]} castShadow>
        <coneGeometry args={[0.28, 0.5, 6]} />
        <meshStandardMaterial color="#5DA05A" flatShading />
      </mesh>
    </group>
  );
}

/** Banca columpio de estructura metálica azul. Mira hacia +Z en su sistema local. */
function Columpio({ position, rot = 0 }: { position: V3; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      {[-0.9, 0.9].map((x) =>
        [-1, 1].map((l) => (
          <Caja key={`${x}${l}`} position={[x, 1.05, l * 0.3]} rotation={[-l * 0.28, 0, 0]} size={[0.06, 2.2, 0.06]} color="#2B6FB0" />
        )),
      )}
      <Caja position={[0, 2.1, 0]} size={[1.9, 0.08, 0.08]} color="#2B6FB0" />
      {[-0.6, 0.6].map((x) => (
        <Caja key={x} position={[x, 1.4, 0]} size={[0.02, 1.4, 0.02]} color="#B8C0C8" sombra={false} />
      ))}
      <Caja position={[0, 0.66, 0]} size={[1.3, 0.08, 0.5]} color="#3A4048" />
      <Caja position={[0, 0.95, -0.24]} size={[1.3, 0.5, 0.06]} color="#3A4048" />
    </group>
  );
}

/** Glorieta octogonal de madera, al nivel del césped. */
function Glorieta({ position }: { position: V3 }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.1, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[2.3, 2.3, 0.2, 8]} />
        <meshStandardMaterial color="#9C6B3E" roughness={0.9} />
      </mesh>
      {Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
        return (
          <group key={i}>
            <Caja position={[Math.cos(a) * 2.05, 1.35, Math.sin(a) * 2.05]} size={[0.14, 2.3, 0.14]} color="#7A4E2A" />
            {i !== 2 && (
              <Caja
                position={[Math.cos(a + Math.PI / 8) * 1.95, 0.6, Math.sin(a + Math.PI / 8) * 1.95]}
                rotation={[0, -(a + Math.PI / 8) + Math.PI / 2, 0]}
                size={[1.5, 0.08, 0.08]}
                color="#7A4E2A"
              />
            )}
          </group>
        );
      })}
      {[-0.8, 0.8].map((x) => (
        <Caja key={x} position={[x, 0.65, 0]} size={[0.7, 0.06, 1.6]} color="#8B5A2B" />
      ))}
      <mesh position={[0, 3.05, 0]} castShadow>
        <coneGeometry args={[2.9, 1.3, 8]} />
        <meshStandardMaterial color="#4A3A30" roughness={0.9} flatShading />
      </mesh>
      <mesh position={[0, 3.85, 0]}>
        <cylinderGeometry args={[0.25, 0.25, 0.5, 8]} />
        <meshStandardMaterial color="#4A3A30" />
      </mesh>
    </group>
  );
}

/**
 * Comedor: edificio blanco con techos metálicos escalonados que bajan hacia el
 * césped y, delante, un toldo a dos aguas con mesas de madera.
 */
function Comedor({ position }: { position: V3 }) {
  const techos = [
    { y: 3.6, z: -1.6, ancho: 7 },
    { y: 3.0, z: -0.2, ancho: 6.4 },
    { y: 2.4, z: 1.2, ancho: 5.6 },
  ];
  return (
    <group position={position}>
      <Caja position={[0, 0.02, 0]} size={[7.4, 0.04, 6]} color="#C9C4B8" sombra={false} />
      {/* Cuerpo del edificio */}
      <Caja position={[0, 1.6, -2]} size={[6.4, 3.2, 1.8]} color={BLANCO} />
      <Caja position={[0, 1.3, -1.08]} size={[5, 1.8, 0.04]} color="#CFE6F5" emisivo={0.25} sombra={false} />
      {/* Techos escalonados sobre columnas */}
      {techos.map((t) => (
        <group key={t.y}>
          <Caja position={[0, t.y, t.z]} size={[t.ancho, 0.12, 1.7]} color="#5E6670" />
          {[-1, 1].map((l) => (
            <Caja key={l} position={[l * (t.ancho / 2 - 0.2), t.y / 2, t.z + 0.6]} size={[0.12, t.y, 0.12]} color="#9AA3AB" />
          ))}
        </group>
      ))}
      {/* Toldo a dos aguas con mesas */}
      <group position={[-1.4, 0, 2.4]}>
        {[-1, 1].map((l) => (
          <Caja key={l} position={[0, 2.05, l * 0.72]} rotation={[l * 0.42, 0, 0]} size={[3.2, 0.05, 1.6]} color="#6F767E" />
        ))}
        {[
          [-1.5, -1.3],
          [1.5, -1.3],
          [-1.5, 1.3],
          [1.5, 1.3],
        ].map(([x, z], i) => (
          <Caja key={i} position={[x, 0.85, z]} size={[0.06, 1.7, 0.06]} color="#9AA3AB" />
        ))}
        {[-0.6, 0.6].map((z) => (
          <group key={z} position={[0, 0, z]}>
            <Caja position={[0, 0.72, 0]} size={[2.4, 0.06, 0.6]} color="#7A4E2A" />
            <Caja position={[0, 0.36, 0]} size={[0.1, 0.72, 0.4]} color="#5C3A1E" />
          </group>
        ))}
      </group>
    </group>
  );
}

/**
 * Murete de concreto (sigue la pendiente) con baranda azul encima, de `desde` a `hasta`.
 */
function MuroBaranda({ desde, hasta }: { desde: V3; hasta: V3 }) {
  const dx = hasta[0] - desde[0];
  const dy = hasta[1] - desde[1];
  const dz = hasta[2] - desde[2];
  const horizontal = Math.hypot(dx, dz);
  const largo = Math.hypot(horizontal, dy);
  const postes = Math.max(2, Math.round(largo / 1.2));
  return (
    <group position={desde} rotation={[0, Math.atan2(dx, dz), 0]}>
      <group rotation={[-Math.atan2(dy, horizontal), 0, 0]}>
        <Caja position={[0, 0.3, largo / 2]} size={[0.16, 0.6, largo]} color="#E4E2DC" />
        <Caja position={[0, 1.0, largo / 2]} size={[0.06, 0.06, largo]} color={BARANDA} />
        {Array.from({ length: postes + 1 }, (_, i) => (
          <Caja key={i} position={[0, 0.8, (largo * i) / postes]} size={[0.04, 0.4, 0.04]} color={BARANDA} sombra={false} />
        ))}
      </group>
    </group>
  );
}

/** Máquina expendedora. Mira hacia -Z en su sistema local. */
function Expendedora({ position, color, rot = 0 }: { position: V3; color: string; rot?: number }) {
  return (
    <group position={position} rotation={[0, rot, 0]}>
      <Caja position={[0, 0.9, 0]} size={[0.9, 1.8, 0.75]} color={color} />
      <Caja position={[-0.12, 1.05, -0.38]} size={[0.55, 1.2, 0.02]} color="#DDEFFB" emisivo={0.45} sombra={false} />
      <Caja position={[0.3, 1.1, -0.38]} size={[0.16, 0.5, 0.02]} color="#1E2328" sombra={false} />
      <Caja position={[-0.12, 0.25, -0.38]} size={[0.55, 0.16, 0.02]} color="#1E2328" sombra={false} />
    </group>
  );
}

/**
 * Edificio de aulas con su escalera en forma de Y invertida: dos subidas que
 * arrancan a los lados desde el patio, se unen en un descanso central y de ahí
 * un solo tramo sube al balcón del segundo piso. Debajo del descanso, entre las
 * dos subidas, hay dos máquinas expendedoras.
 */
function EdificioEscaleras() {
  const ancho = 28;
  const prof = 5;
  const zEd = Z_EDIFICIO + prof / 2;
  const zDescanso = (Z_DESCANSO_INI + Z_DESCANSO_FIN) / 2;
  const largoAbajo = ESC_ABAJO * PASO_PROF;
  const largoArriba = ESC_ARRIBA * PASO_PROF;
  const subeArriba = (Y_PISO2 - Y_DESCANSO) / ESC_ARRIBA;
  return (
    <group>
      {/* Explanada entre el césped y el edificio */}
      <Caja position={[0, 0.01, (Z_MAX + Z_EDIFICIO) / 2]} size={[ancho, 0.04, Z_EDIFICIO - Z_MAX]} color="#D2CDC2" sombra={false} />

      {/* Edificio: dos pisos, columnas azules, balcón corrido y baranda en la azotea */}
      <Caja position={[0, Y_PISO2, zEd]} size={[ancho, Y_PISO2 * 2, prof]} color={BLANCO} />
      <Caja position={[0, Y_PISO2 - 0.12, Z_BALCON + 0.7]} size={[ancho, 0.25, 1.4]} color="#E1E6EA" />
      <Caja position={[0, Y_PISO2 * 2, Z_BALCON + 0.7]} size={[ancho, 0.3, 1.4]} color="#E1E6EA" />
      {[-13, -9, 9, 13].map((x) => (
        <Caja key={x} position={[x, Y_PISO2, Z_BALCON + 0.2]} size={[0.4, Y_PISO2 * 2, 0.4]} color={AZUL_EDIF} />
      ))}
      {[Y_PISO2 + 0.9, Y_PISO2 * 2 + 0.9].map((y) =>
        [-1, 1].map((l) => (
          <Caja
            key={`${y}${l}`}
            position={[l * (ancho / 4 + ARRIBA_ANCHO / 4), y, Z_BALCON + 0.05]}
            size={[ancho / 2 - ARRIBA_ANCHO / 2, 0.05, 0.05]}
            color={BARANDA}
          />
        )),
      )}
      {[1.7, Y_PISO2 + 1.7].map((y) =>
        [-11, -6.5, 6.5, 11].map((x) => <Caja key={`${x}${y}`} position={[x, y, Z_EDIFICIO + 0.01]} size={[2.8, 1.3, 0.05]} color="#3B4E5E" />),
      )}

      {/* Las dos subidas laterales (patas de la Y), macizas y blancas */}
      {[-1, 1].map((l) =>
        Array.from({ length: ESC_ABAJO }, (_, i) => {
          const h = (i + 1) * PASO_ALTO_ABAJO;
          const x = l * (DESCANSO_ANCHO / 2 + (ESC_ABAJO - i - 0.5) * PASO_PROF);
          return <Caja key={`${l}${i}`} position={[x, h / 2, zDescanso]} size={[PASO_PROF, h, DESCANSO_PROF]} color={BLANCO} />;
        }),
      )}

      {/* Descanso donde se unen (losa, abierta por debajo) */}
      <Caja position={[0, Y_DESCANSO - 0.13, zDescanso]} size={[DESCANSO_ANCHO, 0.26, DESCANSO_PROF]} color={BLANCO} />
      <Caja position={[0, Y_DESCANSO + 0.005, zDescanso]} size={[DESCANSO_ANCHO - 0.6, 0.01, DESCANSO_PROF - 0.6]} color="#C9A27E" sombra={false} />

      {/* Tramo único hacia el segundo piso (tronco de la Y) */}
      {Array.from({ length: ESC_ARRIBA }, (_, j) => {
        const h = Y_DESCANSO + (j + 1) * subeArriba;
        return (
          <Caja key={j} position={[0, h / 2, Z_DESCANSO_FIN + (j + 0.5) * PASO_PROF]} size={[ARRIBA_ANCHO, h, PASO_PROF]} color={BLANCO} />
        );
      })}

      {/* Máquinas expendedoras bajo el descanso */}
      {/* frente a frente, cada una pegada a una de las subidas */}
      <Expendedora position={[-(DESCANSO_ANCHO / 2 - 0.45), 0, zDescanso]} rot={-Math.PI / 2} color="#C8102E" />
      <Expendedora position={[DESCANSO_ANCHO / 2 - 0.45, 0, zDescanso]} rot={Math.PI / 2} color="#0A4D9C" />

      {/* Muretes de concreto con baranda azul encima */}
      {[-1, 1].map((l) => (
        <group key={l}>
          {/* subidas laterales: lado del patio y lado del edificio */}
          {[Z_DESCANSO_INI + 0.08, Z_DESCANSO_FIN - 0.08].map((z) => (
            <MuroBaranda key={z} desde={[l * (DESCANSO_ANCHO / 2 + ESC_ABAJO * PASO_PROF), 0, z]} hasta={[l * (DESCANSO_ANCHO / 2), Y_DESCANSO, z]} />
          ))}
          {/* tramo central */}
          <MuroBaranda
            desde={[l * (ARRIBA_ANCHO / 2 - 0.08), Y_DESCANSO, Z_DESCANSO_FIN]}
            hasta={[l * (ARRIBA_ANCHO / 2 - 0.08), Y_PISO2, Z_BALCON]}
          />
          {/* borde trasero del descanso, a los lados del tramo central */}
          <MuroBaranda desde={[l * (DESCANSO_ANCHO / 2), Y_DESCANSO, Z_DESCANSO_FIN - 0.08]} hasta={[l * (ARRIBA_ANCHO / 2), Y_DESCANSO, Z_DESCANSO_FIN - 0.08]} />
        </group>
      ))}
      {/* borde frontal del descanso */}
      <MuroBaranda desde={[-DESCANSO_ANCHO / 2, Y_DESCANSO, Z_DESCANSO_INI + 0.08]} hasta={[DESCANSO_ANCHO / 2, Y_DESCANSO, Z_DESCANSO_INI + 0.08]} />
    </group>
  );
}

/** Edificio alto de la derecha: 5 pisos con balcones de vidrio y escalera exterior. */
function EdificioDerecha() {
  const pisos = 5;
  const altoPiso = 3;
  const largo = 26;
  const prof = 7;
  const x = X_PASILLO + PASILLO_ANCHO / 2 + 4.5 + prof / 2;
  const z = -2;
  const frente = x - prof / 2; // fachada que mira al patio
  return (
    <group>
      <Caja position={[x, (pisos * altoPiso) / 2, z]} size={[prof, pisos * altoPiso, largo]} color="#E6E9EC" />
      {Array.from({ length: pisos }, (_, i) => {
        const y = i * altoPiso;
        return (
          <group key={i}>
            {/* Losa del balcón */}
            <Caja position={[frente - 0.7, y + 0.1, z]} size={[1.4, 0.2, largo]} color="#C9CED3" />
            {/* Ventanas */}
            <Caja position={[frente - 0.01, y + 1.5, z]} size={[0.04, 1.8, largo - 1]} color="#2F3F4C" sombra={false} />
            {/* Baranda de vidrio */}
            {i > 0 && (
              <Caja position={[frente - 1.38, y + 0.65, z]} size={[0.04, 0.9, largo]} color="#A8D4EE" opacidad={0.55} sombra={false} />
            )}
          </group>
        );
      })}
      <Caja position={[frente - 0.7, pisos * altoPiso + 0.1, z]} size={[1.4, 0.2, largo]} color="#C9CED3" />
      <Caja position={[frente - 1.38, pisos * altoPiso + 0.65, z]} size={[0.04, 0.9, largo]} color="#A8D4EE" opacidad={0.55} sombra={false} />
      {/* Escalera exterior en el extremo cercano a las aulas */}
      <group position={[frente - 1.1, 0, z + largo / 2 + 1.4]}>
        <Caja position={[1.1, (pisos * altoPiso) / 2, 0]} size={[2.2, pisos * altoPiso, 2.6]} color="#D5DADF" />
        {Array.from({ length: pisos }, (_, i) => (
          <Caja
            key={i}
            position={[-0.15, i * altoPiso + altoPiso / 2, 0]}
            rotation={[i % 2 ? 0.85 : -0.85, 0, 0]}
            size={[0.06, 0.08, 3.6]}
            color="#8C979F"
          />
        ))}
      </group>
    </group>
  );
}

export default function AreaVerde({ resaltados }: { resaltados: number }) {
  const arboles = useMemo(() => {
    const r = mulberry32(11);
    const lista: { pos: V3; escala: number; color: string }[] = [];
    const agregar = (x: number, z: number) =>
      Math.hypot(x - COMEDOR[0], z - COMEDOR[2]) > 5 &&
      lista.push({ pos: [x, 0, z], escala: 0.85 + r() * 0.6, color: VERDES[Math.floor(r() * VERDES.length)] });
    for (let z = Z_MIN; z <= Z_MAX - 2; z += 3.2) agregar(X_MIN - 1.4 - r() * 0.8, z + r()); // borde izquierdo
    for (let z = Z_MIN + 1; z <= Z_MAX - 1; z += 2.6) agregar(X_MAX + 0.6, z + r() * 0.6); // fila que oculta el pasillo
    for (let x = -10; x <= 10; x += 4) agregar(x + r(), Z_MIN - 2.6 - r()); // detrás de la glorieta
    return lista;
  }, []);

  const personas = useMemo(() => {
    const r = mulberry32(23);
    const total = Math.min(Math.round(resaltados / 2.5), 120);
    const lista: { pos: V3; color: string; alto: number }[] = [];
    const cerca = (x: number, z: number, p: V3, d: number) => Math.hypot(x - p[0], z - p[2]) < d;
    let intentos = 0;
    while (lista.length < total && intentos < 3000) {
      intentos++;
      const x = X_MIN + 0.8 + r() * (X_MAX - X_MIN - 1.6);
      const z = Z_MIN + 1 + r() * (Z_MAX - Z_MIN - 1.5);
      if (TOLDOS.some((t) => cerca(x, z, t.pos, 1.5))) continue;
      if (cerca(x, z, GLORIETA, 2.8)) continue;
      if (Math.abs(x - COMEDOR[0]) < 3.9 && z < COMEDOR[2] + 4) continue;
      lista.push({ pos: [x, 0, z], color: ROPA[Math.floor(r() * ROPA.length)], alto: 0.85 + r() * 0.25 });
    }
    return lista;
  }, [resaltados]);

  return (
    <group>
      {/* Suelo */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial color="#B5DDA4" roughness={1} />
      </mesh>
      <Caja position={[(X_MIN + X_MAX) / 2, -0.01, (Z_MIN + Z_MAX) / 2]} size={[X_MAX - X_MIN, 0.02, Z_MAX - Z_MIN]} color="#7FC46F" sombra={false} />

      {/* Pasillo de la derecha: faroles, maceteros y bancas columpio */}
      <Caja position={[X_PASILLO, 0.01, (Z_MIN + Z_MAX) / 2 + 1]} size={[PASILLO_ANCHO, 0.04, Z_MAX - Z_MIN + 2]} color="#D9D4C8" sombra={false} />
      {[-14, -8, -2, 4, 10].map((z) => (
        <Farol key={z} position={[X_PASILLO - PASILLO_ANCHO / 2 - 0.2, 0, z]} />
      ))}
      {[-11, -5, 1, 7, 12.5].map((z) => (
        <Macetero key={z} position={[X_PASILLO - PASILLO_ANCHO / 2 - 0.3, 0, z]} />
      ))}
      {[-11, -4, 3, 10].map((z) => (
        <Columpio key={z} position={[X_PASILLO + PASILLO_ANCHO / 2 + 0.9, 0, z]} rot={-Math.PI / 2} />
      ))}

      <EdificioEscaleras />
      <EdificioDerecha />
      <Glorieta position={GLORIETA} />
      <Comedor position={COMEDOR} />

      {/* Toldos a los costados */}
      {TOLDOS.map((t, i) => (
        <Toldo key={i} position={t.pos} rot={t.rot} color={COLORES_TOLDO[i % COLORES_TOLDO.length]} />
      ))}

      {arboles.map((a, i) => (
        <Arbol key={i} position={a.pos} escala={a.escala} color={a.color} />
      ))}

      {/* Asistentes (según el aforo estimado) */}
      {personas.map((p, i) => (
        <PersonaDePie key={i} position={p.pos} ropa={p.color} escala={p.alto} />
      ))}

      <Etiqueta position={[X_MIN + 1.6, 3.6, 0]}>Toldos</Etiqueta>
      <Etiqueta position={[X_MAX - 1.6, 3.6, 0]}>Toldos</Etiqueta>
      <Etiqueta position={[0, Y_DESCANSO + 1.6, Z_DESCANSO_INI + 1.1]}>Escaleras</Etiqueta>
      <Etiqueta position={[GLORIETA[0], 4.8, GLORIETA[2]]}>Glorieta</Etiqueta>
      <Etiqueta position={[COMEDOR[0], 4.4, COMEDOR[2]]}>Comedor</Etiqueta>
      <Etiqueta position={[X_PASILLO, 2.8, -4]}>Pasillo</Etiqueta>
    </group>
  );
}
