/**
 * Borde de helado derritiéndose: una curva continua con lenguas de punta
 * redonda, con sombra suave como papel recortado. Si se piden más capas,
 * las de atrás se aclaran hacia el color de abajo.
 *
 * Uso: pegado al borde inferior de la sección que «se derrite».
 *   color: el de la sección que gotea.
 *   hacia: el de lo que queda debajo (las capas de atrás se mezclan con él).
 *   variante: cambia todo (gotas, ancho, largo, ritmo, sentido
 *   del vaivén). Sale de un generador con semilla: el servidor y el
 *   navegador dibujan lo mismo y cada uso se ve y se mueve distinto.
 *
 * La animación (vaivén y respiración de cada capa) está en globals.css y
 * se apaga si el sistema pide menos movimiento.
 */

// Las capas son 140 más anchas por lado que el dibujo: así el vaivén
// nunca deja ver un borde.
const MARGEN = 140;

function generador(semilla: number) {
  let s = (semilla + 1) * 2654435761;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const n = (v: number) => v.toFixed(1);

/** Una capa: franja con onda suave y gotas de cuello fino y punta redonda. */
function trazarCapa(
  azar: () => number,
  base: number,
  largoMax: number,
  ancho: number,
) {
  const DESDE = -MARGEN;
  const HASTA = ancho + MARGEN;
  // Se dibuja de izquierda a derecha y luego se cierra por arriba.
  let x = DESDE;
  let d = `M${DESDE},-12 V${base}`;
  let fondo = base;
  while (x < HASTA) {
    // Tramo ondulado entre gotas.
    const tramo = 10 + azar() * 70;
    // Entre gota y gota, la franja sigue recta.
    d += ` H${n(x + tramo)}`;
    x += tramo;
    if (x >= HASTA) break;
    // Gota: lengua del mismo ancho de principio a fin, con la punta
    // redonda (media circunferencia del mismo ancho, así nunca se ve una
    // bola pegada) y hombros que se abren suave hacia la franja.
    const r = 30 + azar() * 48; // medio ancho de la lengua: ancha, como onda
    const hombro = r * (0.8 + azar() * 0.8);
    const w = r + hombro;
    const c = x + w;
    const largo = Math.max(r * 1.15, r * 0.6 + azar() * largoMax * 0.7);
    const yb = base;
    // Centro de la media circunferencia de la punta.
    const punta = yb + Math.max(largo - r, r * 0.12);
    // El hombro sale horizontal de la franja y llega vertical justo donde
    // empieza el arco: una sola curva continua, sin astillas ni escalones.
    const tiro = Math.min(hombro * 0.6, punta - yb);
    // Solo cuenta lo que cae dentro del dibujo visible.
    if (c > 0 && c < HASTA - MARGEN) fondo = Math.max(fondo, punta + r);
    d +=
      ` C${n(c - r - hombro * 0.55)},${yb} ${n(c - r)},${n(punta - tiro)} ${n(c - r)},${n(punta)}` +
      ` A${n(r)},${n(r)} 0 0 0 ${n(c + r)},${n(punta)}` +
      ` C${n(c + r)},${n(punta - tiro)} ${n(c + r + hombro * 0.55)},${yb} ${n(c + w)},${yb}`;
    x = c + w;
  }
  return { d: `${d} V-12 Z`, fondo };
}

function dibujo(
  variante: number,
  capas: number,
  corto: boolean,
  ancho: number,
) {
  const azar = generador(variante);
  const total = capas || 1;
  const resultado = [];
  for (let i = 0; i < total; i++) {
    // i = 0 es la de adelante (la más corta); las de atrás bajan más.
    const base = 14 + i * (16 + azar() * 12);
    const largoMax = (corto ? 40 : 70) + i * 34 + azar() * 30;
    const capa = trazarCapa(azar, base, largoMax, ancho);
    resultado.push({
      id: `capa-${i}`,
      d: capa.d,
      fondo: capa.fondo,
      ritmo: 9 + azar() * 9,
      retraso: -azar() * 12,
      vaiven: (azar() > 0.5 ? 1 : -1) * (18 + azar() * 34),
      respira: 0.03 + azar() * 0.05,
    });
  }
  return resultado;
}

export function Goteo({
  color,
  hacia = "var(--color-crema)",
  variante = 0,
  capas = 0,
  sombra = true,
  quieto = false,
  corto = false,
  ancho = 1200,
  className = "",
}: {
  color: string;
  hacia?: string;
  variante?: number;
  /** Capas de goteo (por defecto, una sola). */
  capas?: number;
  sombra?: boolean;
  /** Sin movimiento hasta que se pasa el mouse por el padre `.group`. */
  quieto?: boolean;
  /** Gotas más cortas, para cuando hay contenido justo debajo. */
  corto?: boolean;
  /** Ancho del dibujo: menos ancho = ondas más grandes (para tarjetas). */
  ancho?: number;
  className?: string;
}) {
  const lista = dibujo(variante, capas, corto, ancho);
  // Alto justo: la gota más larga, más lo que crece al respirar y la sombra.
  const alto = Math.ceil(Math.max(...lista.map((c) => c.fondo)) * 1.1 + 14);
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${ancho} ${alto}`}
      className={`pointer-events-none block h-auto w-full ${className}`}
    >
      {lista
        .map((c, i) => {
          // Las de atrás se aclaran hacia lo que queda debajo.
          const mezcla =
            i === 0
              ? color
              : `color-mix(in oklab, ${color}, ${hacia} ${Math.min(70, i * 30)}%)`;
          return (
            <path
              key={c.id}
              d={c.d}
              fill={mezcla}
              stroke={i === 0 ? undefined : "var(--filo-goteo)"}
              strokeWidth={i === 0 ? undefined : 1.5}
              className={`capa-goteo ${quieto ? "capa-quieta" : ""}`}
              style={
                {
                  "--ritmo": `${n(c.ritmo)}s`,
                  "--retraso": `${n(c.retraso)}s`,
                  "--vaiven": `${n(c.vaiven)}px`,
                  "--respira": n(1 + c.respira).replace(/0$/, ""),
                  filter: sombra
                    ? "drop-shadow(0 6px 6px rgb(40 15 5 / 0.18))"
                    : undefined,
                } as React.CSSProperties
              }
            />
          );
        })
        .reverse()}
    </svg>
  );
}
