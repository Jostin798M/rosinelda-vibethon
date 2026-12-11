import { useId } from "react";

/**
 * Dibujo de un helado armado, capa por capa: la base (cono, canasta o
 * vasito), las bolas con el color de su sabor y lo de encima (salsas,
 * crema, grageas…). Cada capa nueva cae con una animación corta, para
 * que se vea cómo se construye el helado.
 */

const SABOR: Record<string, string> = {
  naranjilla: "#f2a531",
  mora: "#7a2456",
  guanábana: "#f3efe2",
  piña: "#f6d64c",
  "tomate de árbol": "#d9572b",
  fresa: "#f28cb3",
  maracuyá: "#f4c542",
  mango: "#f7a23a",
  coco: "#f8f4ec",
  taxo: "#f3b45e",
  babaco: "#f1e2a0",
  mortiño: "#4a2552",
  naranja: "#f59a2a",
  limón: "#cbe27c",
  guayaba: "#f29d9d",
  uva: "#86408f",
  chocolate: "#5b3220",
  vainilla: "#f6e6b6",
  "ron pasas": "#cfa77c",
  café: "#8b5a3c",
};

export function colorDeSabor(nombre: string) {
  const sabor = nombre.replace(/^Bola de /i, "").toLowerCase();
  return SABOR[sabor] ?? "#f2c4d6";
}

const SALSA: Record<string, string> = {
  "Salsa de chocolate": "#3d1f12",
  "Salsa de mora": "#6a1a4c",
  Nutella: "#5a2e1a",
};

const RADIO = 30;
const PASO = 33;
const DESVIO = [0, -6, 6, -3, 3];

/** Posiciones fijas (no aleatorias) para que el dibujo no salte al redibujar. */
const PUNTOS = [
  [-18, -14],
  [-6, -24],
  [8, -22],
  [19, -12],
  [-12, -2],
  [2, -10],
  [14, 0],
  [-22, 2],
  [24, -2],
  [-2, 4],
] as const;
const COLORES_GRAGEAS = ["#E81F76", "#6BC4E8", "#F5CE3E", "#1F7A4D", "#ffffff"];

export function DibujoHelado({
  base,
  bolas,
  encima,
  animar = true,
}: {
  /** Nombre del producto de la base, o null si aún no se elige. */
  base: string | null;
  /** Nombres de las bolas, de abajo hacia arriba. */
  bolas: readonly string[];
  encima: readonly string[];
  animar?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const cae = animar
    ? "animate-[caer_0.38s_var(--ease-suave)_both] [transform-box:fill-box]"
    : "";
  const centros = bolas
    .slice(0, 5)
    .map((_, i) => ({ x: 100 + DESVIO[i], y: 150 - i * PASO }));
  const tope = centros.at(-1) ?? { x: 100, y: 178 };
  const sobre = encima.map((n) => n);

  return (
    <svg
      viewBox="0 0 200 260"
      className="h-full w-full"
      role="img"
      aria-label={descripcion(base, bolas, encima)}
    >
      <defs>
        <pattern
          id={`galleta-${id}`}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="10" height="10" fill="#dca45e" />
          <path d="M0 0H10M0 0V10" stroke="#b97f3c" strokeWidth="2.2" />
        </pattern>
      </defs>

      {/* Barquillos: van detrás de las bolas, asomando por arriba. */}
      {sobre.includes("Barquillos") && (
        <g key="barquillos" className={cae}>
          <rect
            x={tope.x - 26}
            y={tope.y - 70}
            width="8"
            height="62"
            rx="4"
            fill="#e9c27a"
            transform={`rotate(-16 ${tope.x - 22} ${tope.y - 10})`}
          />
          <rect
            x={tope.x + 16}
            y={tope.y - 74}
            width="8"
            height="66"
            rx="4"
            fill="#e9c27a"
            transform={`rotate(14 ${tope.x + 20} ${tope.y - 10})`}
          />
        </g>
      )}

      {/* Base */}
      {base === null && (
        <path
          d="M62 168 L138 168 L100 252 Z"
          fill="none"
          stroke="#3b1f12"
          strokeOpacity=".25"
          strokeWidth="2"
          strokeDasharray="6 6"
        />
      )}
      {base === "Cono" && (
        <g key="cono" className={cae}>
          <path d="M60 166 L140 166 L100 254 Z" fill={`url(#galleta-${id})`} />
          <path d="M58 162 H142 V172 H58 Z" rx="5" fill="#c88f47" />
        </g>
      )}
      {base === "Canasta de galleta" && (
        <g key="canasta" className={cae}>
          <path
            d="M46 160 Q56 148 66 160 Q76 148 86 160 Q96 148 106 160 Q116 148 126 160 Q136 148 146 160 Q154 160 154 166 L132 228 Q130 236 120 236 L80 236 Q70 236 68 228 L46 166 Q46 160 46 160 Z"
            fill={`url(#galleta-${id})`}
          />
        </g>
      )}
      {base === "Vasito" && (
        <g key="vasito" className={cae}>
          <path
            d="M62 162 H138 L126 238 Q125 244 118 244 H82 Q75 244 74 238 Z"
            fill="#fff"
            stroke="#3b1f12"
            strokeOpacity=".15"
            strokeWidth="2"
          />
          <path d="M66 186 H134 L131 204 H69 Z" fill="#E81F76" />
        </g>
      )}

      {/* Bolas, de abajo hacia arriba */}
      {bolas.slice(0, 5).map((nombre, i) => {
        const c = centros[i];
        const color = colorDeSabor(nombre);
        return (
          <g key={`${i}-${nombre}`} className={cae}>
            <circle cx={c.x} cy={c.y} r={RADIO} fill={color} />
            {/* borde ondulado de la bola recién servida */}
            <path
              d={`M${c.x - RADIO} ${c.y + 6} q7.5 10 15 0 q7.5 10 15 0 q7.5 10 15 0 q7.5 10 15 0`}
              fill={color}
              stroke="#000"
              strokeOpacity=".08"
            />
            <ellipse
              cx={c.x - 10}
              cy={c.y - 12}
              rx="9"
              ry="5"
              fill="#fff"
              opacity=".35"
            />
          </g>
        );
      })}

      {/* Lo de encima, sobre la bola de arriba */}
      {sobre.map((nombre) => {
        const { x, y } = tope;
        const arriba = bolas.length > 0 ? y - RADIO + 6 : y - 6;
        if (SALSA[nombre]) {
          return (
            <path
              key={nombre}
              className={cae}
              fill={SALSA[nombre]}
              d={`M${x - 27} ${arriba + 14} Q${x - 22} ${arriba - 6} ${x} ${arriba - 8} Q${x + 22} ${arriba - 6} ${x + 27} ${arriba + 14} L${x + 24} ${arriba + 30} Q${x + 21} ${arriba + 36} ${x + 18} ${arriba + 28} L${x + 12} ${arriba + 18} L${x + 6} ${arriba + 38} Q${x + 2} ${arriba + 45} ${x - 2} ${arriba + 37} L${x - 6} ${arriba + 20} L${x - 14} ${arriba + 30} Q${x - 18} ${arriba + 36} ${x - 21} ${arriba + 27} Z`}
            />
          );
        }
        if (nombre === "Crema chantilly") {
          return (
            <g
              key={nombre}
              className={cae}
              fill="#fffdf7"
              stroke="#3b1f12"
              strokeOpacity=".08"
            >
              <ellipse cx={x} cy={arriba - 2} rx="24" ry="10" />
              <ellipse cx={x} cy={arriba - 11} rx="17" ry="8" />
              <ellipse cx={x} cy={arriba - 19} rx="10" ry="6" />
              <path
                d={`M${x - 3} ${arriba - 23} Q${x} ${arriba - 34} ${x + 4} ${arriba - 23} Z`}
              />
            </g>
          );
        }
        if (
          nombre === "Grageas" ||
          nombre === "Fruta picada" ||
          nombre === "Queso rallado"
        ) {
          return (
            <g key={nombre} className={cae}>
              {PUNTOS.map(([dx, dy], i) => {
                const px = x + dx;
                const py = arriba + 14 + dy * 0.7;
                if (nombre === "Queso rallado") {
                  return (
                    <rect
                      key={`${dx}${dy}`}
                      x={px}
                      y={py}
                      width="9"
                      height="2.4"
                      rx="1.2"
                      fill="#f2c94c"
                      transform={`rotate(${(i * 47) % 180} ${px} ${py})`}
                    />
                  );
                }
                if (nombre === "Fruta picada") {
                  return i % 2 === 0 ? (
                    <rect
                      key={`${dx}${dy}`}
                      x={px - 3}
                      y={py - 3}
                      width="7"
                      height="7"
                      rx="1.5"
                      fill={["#e0383e", "#f7a23a", "#7cb342"][i % 3]}
                    />
                  ) : null;
                }
                return (
                  <rect
                    key={`${dx}${dy}`}
                    x={px}
                    y={py}
                    width="6"
                    height="2.6"
                    rx="1.3"
                    fill={COLORES_GRAGEAS[i % COLORES_GRAGEAS.length]}
                    transform={`rotate(${(i * 61) % 180} ${px} ${py})`}
                  />
                );
              })}
            </g>
          );
        }
        return null;
      })}
    </svg>
  );
}

function descripcion(
  base: string | null,
  bolas: readonly string[],
  encima: readonly string[],
) {
  if (!base && bolas.length === 0) return "Helado sin armar";
  const partes = [
    base ?? "Sin base",
    ...bolas.map((b) => b.replace(/^Bola de /i, "bola de ")),
    ...encima,
  ];
  return `Helado: ${partes.join(", ")}`;
}
