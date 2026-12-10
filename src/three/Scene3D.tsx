import { Canvas } from '@react-three/fiber';
import { ContactShadows, OrbitControls } from '@react-three/drei';
import type { EspacioId } from '../types';
import Ludolfo from './Ludolfo';
import Benito from './Benito';
import AreaVerde from './AreaVerde';

interface Props {
  espacioId: EspacioId;
  /** Butacas resaltadas o personas visibles (aforo estimado). */
  resaltados?: number;
  autoRotar?: boolean;
}

const CAMARAS: Record<EspacioId, { pos: [number, number, number]; objetivo: [number, number, number] }> = {
  ludolfo: { pos: [14, 12, 9], objetivo: [0, 1.5, 4.5] },
  benito: { pos: [-13, 13, 15], objetivo: [0.5, 0.8, 0.5] },
  'area-verde': { pos: [0, 17, 30], objetivo: [0, 0, -1] },
};

export default function Scene3D({ espacioId, resaltados = 0, autoRotar = true }: Props) {
  const cam = CAMARAS[espacioId];
  return (
    <Canvas key={espacioId} shadows dpr={[1, 2]} camera={{ position: cam.pos, fov: 42 }}>
      <color attach="background" args={['#EAF3FA']} />
      <fog attach="fog" args={['#EAF3FA', 35, 70]} />
      <hemisphereLight args={['#FFFFFF', '#B9D3E6', 0.95]} />
      <ambientLight intensity={0.25} />
      <directionalLight
        position={[10, 18, 8]}
        intensity={1.5}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-20}
        shadow-camera-right={20}
        shadow-camera-top={20}
        shadow-camera-bottom={-20}
        shadow-bias={-0.0005}
      />

      {espacioId === 'ludolfo' && <Ludolfo resaltados={resaltados} />}
      {espacioId === 'benito' && <Benito resaltados={resaltados} />}
      {espacioId === 'area-verde' && <AreaVerde resaltados={resaltados} />}

      <ContactShadows position={[0, -0.09, 0]} opacity={0.35} scale={60} blur={2.5} far={12} />
      <OrbitControls
        makeDefault
        target={cam.objetivo}
        autoRotate={autoRotar}
        autoRotateSpeed={0.5}
        enablePan={false}
        enableDamping
        minDistance={7}
        maxDistance={40}
        maxPolarAngle={Math.PI / 2.15}
      />
    </Canvas>
  );
}
