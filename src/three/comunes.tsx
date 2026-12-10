import { Html } from '@react-three/drei';
import type { ReactNode } from 'react';

export type V3 = [number, number, number];

export const PALETA = {
  piso: '#E9DCC6',
  pared: '#F7F9FB',
  zocalo: '#1B4A6B',
  asiento: '#A9BED0',
  asientoActivo: '#0A8FD8',
  patas: '#2B3E50',
  escenario: '#8C6A4A',
  escenarioBorde: '#1B4A6B',
  pantalla: '#0A8FD8',
};

export function Etiqueta({ position, children }: { position: V3; children: ReactNode }) {
  return (
    <Html position={position} center zIndexRange={[20, 0]}>
      <span className="label3d">{children}</span>
    </Html>
  );
}

export function Caja({
  position,
  size,
  color,
  rotation,
  sombra = true,
  emisivo,
  opacidad,
}: {
  position: V3;
  size: V3;
  color: string;
  rotation?: V3;
  sombra?: boolean;
  emisivo?: number;
  opacidad?: number;
}) {
  return (
    <mesh position={position} rotation={rotation} castShadow={sombra} receiveShadow>
      <boxGeometry args={size} />
      <meshStandardMaterial
        color={color}
        roughness={0.75}
        emissive={emisivo ? color : '#000000'}
        emissiveIntensity={emisivo ?? 0}
        transparent={opacidad !== undefined}
        opacity={opacidad ?? 1}
      />
    </mesh>
  );
}

export const ROPA = ['#0A8FD8', '#1B4A6B', '#F2C14E', '#E76F51', '#FFFFFF', '#8E7DBE', '#2A9D8F'];
const PIELES = ['#E6B89C', '#C68E6A', '#8D5B3E', '#F1C9A5'];

/** Colores de ropa y piel fijos para la persona número `i` (no cambian al recargar). */
export function aspectoPersona(i: number) {
  return { ropa: ROPA[(i * 5 + 3) % ROPA.length], piel: PIELES[(i * 3 + 1) % PIELES.length] };
}

/** Persona de pie. Con escala 1 mide ~1,2 m (patio); en los auditorios se usa ~1,45. */
export function PersonaDePie({ position, ropa, piel = PIELES[0], escala = 1 }: { position: V3; ropa: string; piel?: string; escala?: number }) {
  return (
    <group position={position} scale={escala}>
      <mesh position={[0, 0.5, 0]} castShadow>
        <capsuleGeometry args={[0.17, 0.5, 4, 8]} />
        <meshStandardMaterial color={ropa} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.05, 0]} castShadow>
        <sphereGeometry args={[0.15, 12, 12]} />
        <meshStandardMaterial color={piel} roughness={0.8} />
      </mesh>
    </group>
  );
}

/** Persona sentada sobre un asiento de ~0,48 m. Mira hacia -Z en su sistema local. */
export function PersonaSentada({ position, ropa, piel, rotacion = 0 }: { position: V3; ropa: string; piel: string; rotacion?: number }) {
  return (
    <group position={position} rotation={[0, rotacion, 0]}>
      <Caja position={[0, 0.56, -0.12]} size={[0.34, 0.14, 0.4]} color="#2E3A46" sombra={false} />
      <Caja position={[0, 0.27, -0.3]} size={[0.3, 0.5, 0.12]} color="#2E3A46" sombra={false} />
      <mesh position={[0, 0.9, 0.04]} castShadow>
        <capsuleGeometry args={[0.17, 0.32, 4, 8]} />
        <meshStandardMaterial color={ropa} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.33, 0.04]} castShadow>
        <sphereGeometry args={[0.14, 12, 12]} />
        <meshStandardMaterial color={piel} roughness={0.8} />
      </mesh>
    </group>
  );
}

/**
 * Butaca roja tipo cine, con brazos. Mira hacia -Z en su sistema local.
 * Siempre es roja; cuando está ocupada (aforo) se marca con una funda azul en la cabecera.
 */
export function ButacaCine({ position, activa }: { position: V3; activa: boolean }) {
  const c = '#9E1B2A';
  return (
    <group position={position}>
      <Caja position={[0, 0.18, 0.12]} size={[0.36, 0.36, 0.12]} color={PALETA.patas} />
      <Caja position={[0, 0.42, 0]} size={[0.5, 0.12, 0.46]} color={c} />
      <Caja position={[0, 0.78, 0.22]} size={[0.5, 0.66, 0.12]} color={c} />
      {activa && (
        <Caja position={[0, 1.02, 0.22]} size={[0.52, 0.2, 0.14]} color={PALETA.asientoActivo} emisivo={0.35} />
      )}
      <Caja position={[-0.27, 0.56, 0.02]} size={[0.05, 0.06, 0.44]} color="#3A2A24" />
      <Caja position={[0.27, 0.56, 0.02]} size={[0.05, 0.06, 0.44]} color="#3A2A24" />
    </group>
  );
}

/** Silla negra apilable de patas metálicas. Mira hacia -Z en su sistema local. */
export function SillaApilable({ position, rotacion = 0, activa }: { position: V3; rotacion?: number; activa: boolean }) {
  const c = activa ? PALETA.asientoActivo : '#1E2328';
  const e = activa ? 0.25 : 0;
  return (
    <group position={position} rotation={[0, rotacion, 0]}>
      {[
        [-0.2, -0.19],
        [0.2, -0.19],
        [-0.2, 0.19],
        [0.2, 0.19],
      ].map(([x, z], i) => (
        <Caja key={i} position={[x, 0.22, z]} size={[0.03, 0.44, 0.03]} color="#3B4148" sombra={false} />
      ))}
      <Caja position={[0, 0.46, 0]} size={[0.46, 0.06, 0.44]} color={c} emisivo={e} />
      <Caja position={[0, 0.8, 0.21]} size={[0.46, 0.4, 0.05]} color={c} emisivo={e} />
    </group>
  );
}

