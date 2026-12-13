/**
 * Borde de helado derritiéndose: una franja ondulada con chorros que se
 * estiran despacio y, de vez en cuando, sueltan una gota. Se pinta con el
 * color del texto (currentColor): ponle `text-crema`, etc., y colócalo
 * pegado al borde de la sección que «se derrite».
 *
 * Cada `variante` dibuja otra onda y otros chorros (posición, grosor,
 * largo y ritmo), para que el efecto no se vea repetido. Los números
 * salen de un generador con semilla: el servidor y el navegador dibujan
 * exactamente lo mismo.
 *
 * Los chorros nacen arriba del todo, escondidos dentro de la franja: por
 * mucho que se encojan, su punta redonda de arriba nunca asoma bajo la
 * onda. La animación vive en globals.css (.chorro, .gota) y se apaga si
 * el sistema pide menos movimiento.
 */

const ANCHO = 1200;
const BASE = 34; // donde termina la franja (la onda baila alrededor)

function generador(semilla: number) {
  let s = semilla * 2654435761;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function dibujo(variante: number) {
  const azar = generador(variante + 1);
  // Onda: tramos de ancho distinto que suben y bajan poco.
  let onda = `M0,0 H${ANCHO} V${BASE}`;
  let x = ANCHO;
  while (x > 0) {
    const tramo = 70 + azar() * 90;
    const siguiente = Math.max(0, x - tramo);
    const alto = BASE + (azar() - 0.4) * 22;
    onda += ` Q${(x + siguiente) / 2},${alto.toFixed(1)} ${siguiente.toFixed(1)},${BASE}`;
    x = siguiente;
  }
  onda += " Z";

  // Chorros: separados entre sí, unos gordos y largos, otros cortitos.
  const chorros: {
    x: number;
    ancho: number;
    largo: number;
    retraso: number;
    ritmo: number;
  }[] = [];
  x = 10 + azar() * 40;
  while (x < ANCHO - 30) {
    const ancho = 18 + azar() * 34;
    chorros.push({
      x,
      ancho,
      largo: 30 + azar() * 90,
      retraso: azar() * 3,
      ritmo: 4.5 + azar() * 3,
    });
    x += ancho + 40 + azar() * 90;
  }
  return { onda, chorros };
}

export function Goteo({
  className = "",
  variante = 0,
}: {
  className?: string;
  variante?: number;
}) {
  const { onda, chorros } = dibujo(variante);
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${ANCHO} 160`}
      className={`pointer-events-none block h-auto w-full ${className}`}
      fill="currentColor"
    >
      <path d={onda} />
      {chorros.map((c) => (
        <g key={c.x}>
          <rect
            className="chorro"
            x={c.x.toFixed(1)}
            y={0}
            width={c.ancho.toFixed(1)}
            height={(BASE + c.largo).toFixed(1)}
            rx={(c.ancho / 2).toFixed(1)}
            style={{
              animationDelay: `-${c.retraso.toFixed(2)}s`,
              animationDuration: `${c.ritmo.toFixed(2)}s`,
            }}
          />
          {c.largo > 85 && (
            <circle
              className="gota"
              cx={(c.x + c.ancho / 2).toFixed(1)}
              cy={(BASE + c.largo - c.ancho / 3).toFixed(1)}
              r={(c.ancho / 3.4).toFixed(1)}
              style={{
                animationDelay: `${c.retraso.toFixed(2)}s`,
                animationDuration: `${(c.ritmo * 1.6).toFixed(2)}s`,
              }}
            />
          )}
        </g>
      ))}
    </svg>
  );
}
