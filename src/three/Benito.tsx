import { useMemo } from 'react';
import { aspectoPersona, Caja, Etiqueta, PALETA, PersonaDePie, PersonaSentada, SillaApilable, type V3 } from './comunes';

/**
 * Auditorio Hno. Benito Campos del Río (100 sillas).
 * Sala plana. Una fila de pilares, pegada a las sillas, separa el pasillo lateral.
 * Al otro lado, ventanas con cortinas rojas. Al frente, el escenario: una gran
 * abertura en la pared, elevada, con las cortinas abiertas (nada sobresale a la sala).
 * La puerta está en la esquina del fondo, del lado del pasillo.
 */

const X_IZQ = -6.8; // pared del pasillo
const X_DER = 5.4; // pared de las ventanas
const X_PILARES = -4.1;
const Z_BOCA = -6.4; // pared del escenario (boca de escena)
const Z_FONDO = 9;
const ANCHO = X_DER - X_IZQ;
const LARGO = Z_FONDO - Z_BOCA;
const X_MEDIO = (X_IZQ + X_DER) / 2;
const Z_MEDIO = (Z_BOCA + Z_FONDO) / 2;
const ALTO = 3.6;
const ROJO = '#7A1426';
const MADERA = '#B5793F';

// Escenario: abertura en la pared, elevada
const BOCA_ANCHO = 8.4;
const BOCA_X = (X_PILARES + X_DER) / 2;
const ESC_ALTO = 0.8; // altura del piso del escenario
const ESC_PROF = 3.2;
const BOCA_ALTO = 2.5; // alto de la abertura sobre el piso del escenario

const FILAS = 10;
const POR_BLOQUE = 5;
const PASO_X = 0.62;
const PASO_Z = 1.0;
const PASILLO = 1.2;
const X_SILLAS = BOCA_X;
const Z_PRIMERA = -4.2;

const Z_PILARES = [-4, 0, 4, 8];
const Z_VENTANAS = [-3.8, 0.1, 4, 7.6];
const X_PUERTA = X_IZQ + 1.1; // esquina del fondo, del lado del pasillo

export default function Benito({ resaltados }: { resaltados: number }) {
  // El aforo llena primero el escenario (quien habla) y luego las sillas
  const orador = resaltados > 0;
  const publico = Math.max(0, resaltados - 1);

  const sillas = useMemo(() => {
    const lista: V3[] = [];
    for (let r = 0; r < FILAS; r++) {
      for (const lado of [-1, 1]) {
        for (let c = 0; c < POR_BLOQUE; c++) {
          const x = X_SILLAS + lado * (PASILLO / 2 + PASO_X / 2 + c * PASO_X);
          lista.push([x, 0, Z_PRIMERA + r * PASO_Z]);
        }
      }
    }
    // Ordena cada fila de izquierda a derecha para que el resaltado avance fila por fila
    return lista.sort((a, b) => a[2] - b[2] || a[0] - b[0]);
  }, []);

  const bocaIzq = BOCA_X - BOCA_ANCHO / 2;
  const bocaDer = BOCA_X + BOCA_ANCHO / 2;
  const zEsc = Z_BOCA - ESC_PROF / 2;

  return (
    <group>
      {/* Piso terrazo */}
      <Caja position={[X_MEDIO, -0.05, Z_MEDIO]} size={[ANCHO, 0.1, LARGO]} color="#DAD7D0" sombra={false} />

      {/* Pared del escenario con la abertura (boca de escena) */}
      <Caja position={[(X_IZQ + bocaIzq) / 2, ALTO / 2, Z_BOCA - 0.15]} size={[bocaIzq - X_IZQ, ALTO, 0.3]} color={PALETA.pared} />
      <Caja position={[(bocaDer + X_DER) / 2, ALTO / 2, Z_BOCA - 0.15]} size={[X_DER - bocaDer, ALTO, 0.3]} color={PALETA.pared} />
      <Caja position={[BOCA_X, ESC_ALTO / 2, Z_BOCA - 0.15]} size={[BOCA_ANCHO, ESC_ALTO, 0.3]} color={MADERA} />
      <Caja
        position={[BOCA_X, (ESC_ALTO + BOCA_ALTO + ALTO) / 2, Z_BOCA - 0.15]}
        size={[BOCA_ANCHO, ALTO - ESC_ALTO - BOCA_ALTO, 0.3]}
        color={PALETA.pared}
      />
      <Caja position={[BOCA_X, ESC_ALTO + 0.03, Z_BOCA + 0.01]} size={[BOCA_ANCHO, 0.06, 0.32]} color={MADERA} />

      {/* Caja del escenario detrás de la pared */}
      {/* Empieza detrás de la pared para no superponerse con ella (evita parpadeo de colores) */}
      <Caja position={[BOCA_X, ESC_ALTO / 2, zEsc - 0.15]} size={[BOCA_ANCHO, ESC_ALTO, ESC_PROF - 0.3]} color={MADERA} />
      <Caja position={[BOCA_X, ALTO / 2, Z_BOCA - ESC_PROF - 0.15]} size={[BOCA_ANCHO + 0.6, ALTO, 0.3]} color="#E9E4DA" />
      {[bocaIzq - 0.15, bocaDer + 0.15].map((x) => (
        <Caja key={x} position={[x, ALTO / 2, zEsc - 0.15]} size={[0.3, ALTO, ESC_PROF - 0.3]} color="#E9E4DA" />
      ))}

      {/* Cortinas abiertas, recogidas a los lados, y bambalina arriba */}
      {[-1, 1].map((l) => (
        <Caja
          key={l}
          position={[BOCA_X + l * (BOCA_ANCHO / 2 - 0.4), ESC_ALTO + BOCA_ALTO / 2, Z_BOCA - 0.45]}
          size={[0.8, BOCA_ALTO, 0.25]}
          color={ROJO}
        />
      ))}
      <Caja position={[BOCA_X, ESC_ALTO + BOCA_ALTO - 0.2, Z_BOCA - 0.4]} size={[BOCA_ANCHO, 0.4, 0.15]} color="#8A1A2E" />
      {/* Atril de madera sobre el escenario */}
      <group position={[BOCA_X + 2.2, ESC_ALTO, Z_BOCA - 1.1]}>
        <Caja position={[0, 0.55, 0]} size={[0.7, 1.1, 0.5]} color="#A86A34" />
        <Caja position={[0, 1.13, -0.03]} size={[0.8, 0.06, 0.6]} color="#7C4E26" />
        {orador && <PersonaDePie position={[0, 0, -0.6]} escala={1.45} {...aspectoPersona(0)} />}
      </group>

      {/* Pared de las ventanas (cortinas rojas) */}
      <Caja position={[X_DER + 0.15, ALTO / 2, Z_MEDIO]} size={[0.3, ALTO, LARGO]} color={PALETA.pared} />
      <Caja position={[X_DER - 0.02, 0.95, Z_MEDIO]} size={[0.06, 0.08, LARGO]} color={MADERA} />
      {Z_VENTANAS.map((z) => (
        <group key={z} position={[X_DER - 0.02, 0, z]}>
          <Caja position={[0, 2.15, 0]} size={[0.04, 1.9, 2.4]} color="#26313B" />
          <Caja position={[-0.04, 2.15, 0]} size={[0.02, 1.9, 0.06]} color="#9AA3AB" sombra={false} />
          {[-1, 1].map((l) => (
            <Caja key={l} position={[-0.1, 2.0, l * 1.35]} size={[0.12, 2.6, 0.5]} color={ROJO} />
          ))}
        </group>
      ))}

      {/* Pared del pasillo (recortada) con rodapié de madera */}
      <Caja position={[X_IZQ - 0.15, 0.6, Z_MEDIO]} size={[0.3, 1.2, LARGO]} color={PALETA.pared} />
      <Caja position={[X_IZQ + 0.02, 0.95, Z_MEDIO]} size={[0.06, 0.08, LARGO]} color={MADERA} />

      {/* Pared del fondo (recortada) con la puerta en la esquina derecha */}
      <Caja position={[(X_IZQ + X_PUERTA - 0.75) / 2, 0.6, Z_FONDO + 0.15]} size={[X_PUERTA - 0.75 - X_IZQ + 0.3, 1.2, 0.3]} color={PALETA.pared} />
      <group position={[X_PUERTA, 0, Z_FONDO + 0.1]}>
        <Caja position={[0, 2.35, 0]} size={[1.7, 0.3, 0.3]} color={PALETA.pared} />
        <Caja position={[-0.75, 1.1, 0]} size={[0.2, 2.2, 0.3]} color={PALETA.pared} />
        <Caja position={[0.75, 1.1, 0]} size={[0.2, 2.2, 0.3]} color={PALETA.pared} />
        {/* Hoja abierta hacia dentro */}
        <Caja position={[0.35, 1.05, -0.45]} rotation={[0, -1.2, 0]} size={[0.06, 2.1, 0.75]} color="#C98B4A" />
      </group>
      <Caja position={[(X_PUERTA + 0.75 + X_DER + 0.3) / 2, 0.6, Z_FONDO + 0.15]} size={[X_DER + 0.3 - X_PUERTA - 0.75, 1.2, 0.3]} color={PALETA.pared} />

      {/* Pilares pegados a las sillas, separan el pasillo */}
      {Z_PILARES.map((z) => (
        <Caja key={z} position={[X_PILARES, ALTO / 2, z]} size={[0.5, ALTO, 0.5]} color="#EEEAE2" />
      ))}
      <Caja position={[X_PILARES, ALTO - 0.2, Z_MEDIO]} size={[0.45, 0.4, LARGO]} color="#EEEAE2" />

      {/* Sillas */}
      {sillas.map((p, i) => (
        <group key={i}>
          <SillaApilable position={p} activa={i < publico} />
          {i < publico && <PersonaSentada position={p} {...aspectoPersona(i + 1)} />}
        </group>
      ))}

      <Etiqueta position={[BOCA_X, ALTO + 0.5, Z_BOCA]}>Escenario</Etiqueta>
      <Etiqueta position={[(X_IZQ + X_PILARES) / 2, 0.6, 2]}>Pasillo</Etiqueta>
      <Etiqueta position={[X_PUERTA, 2.9, Z_FONDO]}>Puerta</Etiqueta>
      <Etiqueta position={[X_DER, ALTO + 0.4, Z_VENTANAS[1]]}>Ventanas</Etiqueta>
      <Etiqueta position={[X_SILLAS, 1.6, Z_PRIMERA + FILAS * PASO_Z - 0.5]}>{FILAS * POR_BLOQUE * 2} sillas</Etiqueta>
    </group>
  );
}
