/**
 * Borde de helado derritiéndose: una franja ondulada con chorros que se
 * estiran despacio y, de vez en cuando, sueltan una gota. Se pinta con el
 * color del texto (currentColor): ponle `text-fucsia`, `text-crema`, etc.,
 * y colócalo pegado al borde de la sección que «se derrite».
 *
 * La animación vive en globals.css (.chorro, .gota) y se apaga si el
 * sistema pide menos movimiento.
 */

// [x, ancho, largo, retraso en s]. Fijos para que el servidor y el
// navegador dibujen lo mismo.
const CHORROS = [
  [40, 34, 70, 0],
  [150, 22, 46, 1.2],
  [235, 46, 104, 0.4],
  [370, 26, 58, 2.1],
  [455, 38, 84, 0.9],
  [590, 20, 40, 1.7],
  [660, 52, 118, 0.2],
  [810, 28, 62, 1.4],
  [905, 40, 92, 0.6],
  [1035, 24, 50, 2.4],
  [1110, 44, 76, 1],
] as const;

function onda() {
  let d = "M0,0 H1200 V26";
  for (let x = 1200; x > 0; x -= 100) {
    d += ` Q${x - 25},${x % 200 ? 40 : 14} ${x - 50},26 T${x - 100},26`;
  }
  return `${d} Z`;
}
const ONDA = onda();

export function Goteo({
  className = "",
  invertido = false,
}: {
  className?: string;
  /** Gotea hacia arriba (para el borde superior de una sección). */
  invertido?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 1200 150"
      className={`pointer-events-none block h-auto w-full ${invertido ? "-scale-y-100" : ""} ${className}`}
      fill="currentColor"
    >
      <path d={ONDA} />
      {CHORROS.map(([x, ancho, largo, retraso]) => (
        <g key={x}>
          <rect
            className="chorro"
            x={x}
            y={10}
            width={ancho}
            height={largo}
            rx={ancho / 2}
            style={{ animationDelay: `${retraso}s` }}
          />
          {largo > 80 && (
            <circle
              className="gota"
              cx={x + ancho / 2}
              cy={10 + largo - ancho / 4}
              r={ancho / 3.2}
              style={{ animationDelay: `${retraso + 1.5}s` }}
            />
          )}
        </g>
      ))}
    </svg>
  );
}
