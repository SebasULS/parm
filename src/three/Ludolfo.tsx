import { useMemo } from 'react';
import { aspectoPersona, ButacaCine, Caja, Etiqueta, PALETA, PersonaDePie, PersonaSentada, SillaApilable, type V3 } from './comunes';

/**
 * Auditorio Hno. Ludolfo Ojeda y Ojeda (70 butacas).
 * Sala larga en gradería con un solo bloque de 5 butacas rojas pegadas por fila:
 * 5 filas abajo, un descanso con la puerta y 9 filas arriba (5 × 14 = 70).
 * Pasillos laterales para subir y bajar. Abajo, la mesa del jurado y la pantalla;
 * arriba, en la pared del fondo, la ventana de proyección (como en un cine).
 */

const POR_FILA = 5;
const FILAS_ABAJO = 5;
const FILAS_ARRIBA = 9;
const FILAS = FILAS_ABAJO + FILAS_ARRIBA;
const PASO_X = 0.54; // butacas juntas
const PASO_Z = 0.9;
const ALTO = 0.26; // altura de cada escalón
const ALTO_ESCENARIO = ALTO; // el escenario del jurado llega a la altura de la 2.ª fila
const PASILLO_LATERAL = 1.1;
const DESCANSO = 1.1; // espacio extra entre el bloque de abajo y el de arriba (puerta)

const Z0 = 1; // primera fila
const Z_FRENTE = -4.6; // pared de la pantalla
const Z_ESCENARIO_FIN = -0.15; // borde del escenario del jurado hacia el público
const ANCHO = POR_FILA * PASO_X + 2 * PASILLO_LATERAL;

const zFila = (r: number) => Z0 + r * PASO_Z + (r >= FILAS_ABAJO ? DESCANSO : 0);
const zInicioEscalon = (r: number) => zFila(r) - PASO_Z / 2 - 0.05;
const Z_FONDO = zFila(FILAS - 1) + 0.8;
const LARGO = Z_FONDO - Z_FRENTE;
const Z_MEDIO = (Z_FONDO + Z_FRENTE) / 2;
const ALTO_TOPE = (FILAS - 1) * ALTO; // altura de la última fila
const ALTO_PARED = ALTO_TOPE + 3;
const Y_PUERTA = (FILAS_ABAJO - 1) * ALTO;
const Z_PUERTA = (zFila(FILAS_ABAJO - 1) + 0.35 + zInicioEscalon(FILAS_ABAJO)) / 2;

const JURADOS_X = [-0.8, 0, 0.8];
const MESA: V3 = [-0.3, ALTO_ESCENARIO, -2.4];
const ATRIL: V3 = [1.85, ALTO_ESCENARIO, -1.4];

export default function Ludolfo({ resaltados }: { resaltados: number }) {
  // El aforo llena primero el escenario (3 jurados y quien habla) y luego las butacas
  const jurados = Math.min(JURADOS_X.length, resaltados);
  const orador = resaltados > JURADOS_X.length;
  const publico = Math.max(0, resaltados - JURADOS_X.length - 1);

  const asientos = useMemo(() => {
    const lista: V3[] = [];
    for (let r = 0; r < FILAS; r++) {
      for (let c = 0; c < POR_FILA; c++) {
        lista.push([(c - (POR_FILA - 1) / 2) * PASO_X, r * ALTO, zFila(r)]);
      }
    }
    return lista;
  }, []);

  return (
    <group>
      {/* Piso de la zona de presentación */}
      <Caja position={[0, -0.05, Z_MEDIO]} size={[ANCHO, 0.1, LARGO]} color="#C9A77C" sombra={false} />

      {/* Gradería: cada escalón cubre todo el ancho (también los pasillos laterales) */}
      {Array.from({ length: FILAS - 1 }, (_, i) => i + 1).map((r) => {
        const zIni = zInicioEscalon(r);
        return (
          <Caja
            key={r}
            position={[0, r * ALTO - ALTO / 2, (zIni + Z_FONDO) / 2]}
            size={[ANCHO - 0.02, ALTO, Z_FONDO - zIni]}
            color="#A98F72"
          />
        );
      })}

      {/* Pared frontal con pantalla */}
      <Caja position={[0, ALTO_PARED / 2, Z_FRENTE - 0.15]} size={[ANCHO + 0.6, ALTO_PARED, 0.3]} color={PALETA.pared} />
      <group position={[0, 2.4, Z_FRENTE + 0.02]}>
        <Caja position={[0, 0, 0]} size={[3.9, 2.2, 0.08]} color="#16324A" />
        <Caja position={[0, 0, 0.05]} size={[3.6, 1.9, 0.04]} color={PALETA.pantalla} emisivo={0.55} sombra={false} />
      </group>

      {/* Pared del fondo con la ventana de proyección */}
      <Caja position={[0, ALTO_PARED / 2, Z_FONDO + 0.15]} size={[ANCHO + 0.6, ALTO_PARED, 0.3]} color={PALETA.pared} />
      <group position={[0, ALTO_TOPE + 2.1, Z_FONDO - 0.02]}>
        <Caja position={[0, 0, 0]} size={[1.1, 0.9, 0.06]} color="#5A3A22" />
        <Caja position={[0, 0, -0.03]} size={[0.9, 0.7, 0.04]} color="#1B2630" emisivo={0.15} sombra={false} />
      </group>

      {/* Pared izquierda alta, con la puerta en el descanso */}
      <Caja position={[-ANCHO / 2 - 0.15, ALTO_PARED / 2, Z_MEDIO]} size={[0.3, ALTO_PARED, LARGO]} color={PALETA.pared} />
      <group position={[-ANCHO / 2 + 0.02, Y_PUERTA, Z_PUERTA]}>
        <Caja position={[0, 1.08, 0]} size={[0.08, 2.16, 1.1]} color="#5A3A22" />
        <Caja position={[0.03, 1.05, -0.26]} size={[0.06, 2.0, 0.48]} color="#C98B4A" />
        <Caja position={[0.03, 1.05, 0.26]} size={[0.06, 2.0, 0.48]} color="#C98B4A" />
      </group>

      {/* Pared derecha recortada (maqueta), sigue la gradería */}
      {Array.from({ length: FILAS }, (_, r) => {
        const z0 = r === 0 ? Z_FRENTE : zInicioEscalon(r);
        const z1 = r === FILAS - 1 ? Z_FONDO : zInicioEscalon(r + 1);
        const h = r * ALTO + 1.1;
        return <Caja key={r} position={[ANCHO / 2 + 0.15, h / 2, (z0 + z1) / 2]} size={[0.3, h, z1 - z0]} color={PALETA.pared} />;
      })}

      {/* Escenario del jurado, elevado a la altura de la 2.ª fila, con escalones a los lados */}
      <Caja
        position={[0, ALTO_ESCENARIO / 2, (Z_FRENTE + Z_ESCENARIO_FIN) / 2]}
        size={[ANCHO - 0.02, ALTO_ESCENARIO, Z_ESCENARIO_FIN - Z_FRENTE]}
        color="#8C6A4A"
      />
      <Caja position={[0, ALTO_ESCENARIO + 0.01, Z_ESCENARIO_FIN - 0.04]} size={[ANCHO - 0.02, 0.02, 0.08]} color={PALETA.zocalo} sombra={false} />
      {[-1, 1].map((l) => (
        <Caja
          key={l}
          position={[l * (ANCHO / 2 - PASILLO_LATERAL / 2), ALTO_ESCENARIO / 4, Z_ESCENARIO_FIN + 0.18]}
          size={[PASILLO_LATERAL - 0.1, ALTO_ESCENARIO / 2, 0.36]}
          color="#8C6A4A"
        />
      ))}

      {/* Mesa del jurado (mira al público) */}
      <group position={MESA}>
        <Caja position={[0, 0.74, 0]} size={[2.8, 0.06, 0.8]} color="#8C6A4A" />
        <Caja position={[0, 0.38, 0.38]} size={[2.8, 0.72, 0.04]} color={PALETA.zocalo} />
        {JURADOS_X.map((x, i) => (
          <group key={x}>
            <SillaApilable position={[x, 0, -0.65]} rotacion={Math.PI} activa={false} />
            {i < jurados && (
              <PersonaSentada position={[x, 0, -0.65]} rotacion={Math.PI} {...aspectoPersona(i)} />
            )}
          </group>
        ))}
      </group>
      {/* Atril y quien habla */}
      <group position={ATRIL}>
        <Caja position={[0, 0.55, 0]} size={[0.55, 1.1, 0.45]} color="#8C6A4A" />
        <Caja position={[0, 1.13, -0.03]} size={[0.65, 0.06, 0.55]} color="#6B4E35" />
        {orador && <PersonaDePie position={[0, 0, -0.55]} escala={1.45} {...aspectoPersona(3)} />}
      </group>

      {/* Butacas y público: se llenan desde la primera fila */}
      {asientos.map((p, i) => (
        <group key={i}>
          <ButacaCine position={p} activa={i < publico} />
          {i < publico && <PersonaSentada position={p} {...aspectoPersona(i + 4)} />}
        </group>
      ))}

      <Etiqueta position={[0, 3.7, Z_FRENTE + 0.2]}>Pantalla</Etiqueta>
      <Etiqueta position={[-0.3, 2.3, -2.4]}>Mesa del jurado</Etiqueta>
      <Etiqueta position={[-ANCHO / 2 + 0.3, Y_PUERTA + 2.6, Z_PUERTA]}>Puerta</Etiqueta>
      <Etiqueta position={[0, ALTO_TOPE + 3, Z_FONDO]}>Proyección</Etiqueta>
      <Etiqueta position={[0, ALTO_TOPE / 2 + 1.6, zFila(FILAS_ABAJO + 3)]}>{FILAS * POR_FILA} butacas</Etiqueta>
    </group>
  );
}
