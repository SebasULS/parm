import { Suspense, lazy } from 'react';
import { Move3d } from 'lucide-react';
import type { EspacioId } from '../types';

const Scene3D = lazy(() => import('../three/Scene3D'));

interface Props {
  espacioId: EspacioId;
  resaltados?: number;
  className?: string;
  autoRotar?: boolean;
}

export default function Visor3D({ espacioId, resaltados = 0, className = '', autoRotar }: Props) {
  return (
    <div className={`relative overflow-hidden bg-[#EAF3FA] ${className}`}>
      <Suspense
        fallback={
          <div className="grid h-full w-full place-items-center text-sm text-lasalle-navy/60">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 animate-ping rounded-full bg-lasalle-blue" />
              Cargando vista 3D…
            </div>
          </div>
        }
      >
        <Scene3D espacioId={espacioId} resaltados={resaltados} autoRotar={autoRotar} />
      </Suspense>
      <div className="pointer-events-none absolute bottom-3 right-3 flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-[11px] text-lasalle-navy shadow-sm backdrop-blur">
        <Move3d className="h-3.5 w-3.5" /> Arrastra para girar · rueda para acercar
      </div>
    </div>
  );
}
