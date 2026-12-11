import { useId } from "react";

/**
 * Dibujo de un helado armado, capa por capa: la base (cono, canasta o
 * vasito), las bolas y lo de encima.
 *
 * Cada bola no es un círculo: tiene la cúpula irregular de una bola
 * servida con cuchara, el borde ondulado abajo, brillo y sombra, gotas
 * que se derriten y, según el sabor, semillas o trocitos. La primera bola
 * se hunde dentro de la canasta o del vasito (se dibuja su parte de
 * adelante encima). Cada capa nueva cae a su lugar y las gotas crecen
 * despacio, como si se derritiera.
 */

const SABOR: Record<string, string> = {
  naranjilla: "#f2a531",
  mora: "#8a2a62",
  guanábana: "#f3efe2",
  piña: "#f6d64c",
  "tomate de árbol": "#e0643a",
  fresa: "#f497bb",
  maracuyá: "#f4c542",
  mango: "#f7a23a",
  coco: "#f8f4ec",
  taxo: "#f3b45e",
  babaco: "#f1e2a0",
  mortiño: "#5a2d63",
  naranja: "#f59a2a",
  limón: "#d3e88a",
  guayaba: "#f4a3a3",
  uva: "#8f4a99",
  chocolate: "#6b3a22",
  vainilla: "#f7e8bd",
  "ron pasas": "#e3c79a",
  café: "#9a6544",
};

/** Lo que se ve dentro de algunos sabores. */
const TROCITOS: Record<string, string> = {
  mora: "#3d0d2b",
  mortiño: "#26102c",
  fresa: "#d23b6f",
  maracuyá: "#2d1a08",
  "tomate de árbol": "#6b1d0b",
  guayaba: "#d0566a",
  uva: "#4e1e59",
  "ron pasas": "#5b2c12",
  vainilla: "#4a3420",
  café: "#4a2a18",
  coco: "#e2d6bf",
};

const nombreSabor = (nombre: string) =>
  nombre.replace(/^Bola de /i, "").toLowerCase();

export function colorDeSabor(nombre: string) {
  return SABOR[nombreSabor(nombre)] ?? "#f2c4d6";
}

const SALSA: Record<string, string> = {
  "Salsa de chocolate": "#3d1f12",
  "Salsa de mora": "#6a1a4c",
  Nutella: "#5a2e1a",
};

const R = 32;
/** Cuánto sube cada bola sobre la anterior. */
const PASO = 43;
const DESVIO = [0, -4, 4, -2, 2];
/** La boca de la base: ahí se apoya la primera bola. */
const BOCA = 166;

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
const SEMILLAS = [
  [-14, -12],
  [6, -18],
  [16, -4],
  [-4, -2],
  [-20, 2],
  [10, 6],
  [-8, -20],
] as const;
const COLORES_GRAGEAS = ["#E81F76", "#6BC4E8", "#F5CE3E", "#1F7A4D", "#ffffff"];

/** Cúpula irregular con borde ondulado abajo (donde la cuchara la cortó). */
function formaBola(cx: number, cy: number, i: number) {
  const labio = cy + R * 0.32;
  // Pequeñas diferencias por bola para que no sean todas iguales.
  const v = [0, 2, -2, 1, -1][i % 5];
  let d = `M${cx - R} ${labio}`;
  d += ` C${cx - R * 1.08} ${cy - R * 0.5} ${cx - R * 0.62 + v} ${cy - R * 1.04} ${cx - R * 0.08} ${cy - R}`;
  d += ` C${cx + R * 0.18} ${cy - R * 1.08 - v} ${cx + R * 0.42} ${cy - R * 0.96} ${cx + R * 0.6} ${cy - R * 0.84}`;
  d += ` C${cx + R * 0.95} ${cy - R * 0.62} ${cx + R * 1.1} ${cy - R * 0.1} ${cx + R} ${labio}`;
  // Ondas del borde, de derecha a izquierda.
  const ondas = 6;
  const ancho = (2 * R) / ondas;
  for (let k = 0; k < ondas; k++) {
    const x = cx + R - k * ancho;
    const hondo = R * (k % 2 === 0 ? 0.24 : 0.18);
    d += ` Q${x - ancho / 2} ${labio + hondo} ${x - ancho} ${labio}`;
  }
  return `${d} Z`;
}

/** Línea del borde ondulado, para marcarlo un poco más oscuro. */
function lineaBorde(cx: number, cy: number) {
  const labio = cy + R * 0.32;
  const ondas = 6;
  const ancho = (2 * R) / ondas;
  let d = `M${cx + R} ${labio}`;
  for (let k = 0; k < ondas; k++) {
    const x = cx + R - k * ancho;
    d += ` Q${x - ancho / 2} ${labio + R * (k % 2 === 0 ? 0.24 : 0.18)} ${x - ancho} ${labio}`;
  }
  return d;
}

/** Una gota que cuelga: ancho, largo y punta redonda. */
function gota(x: number, y: number, largo: number, ancho = 7) {
  const a = ancho / 2;
  return `M${x - a} ${y} L${x - a} ${y + largo} Q${x - a} ${y + largo + a * 1.6} ${x} ${y + largo + a * 1.6} Q${x + a} ${y + largo + a * 1.6} ${x + a} ${y + largo} L${x + a} ${y} Z`;
}

export function DibujoHelado({
  base,
  bolas,
  encima,
  animar = true,
  decorativo = false,
}: {
  /** Nombre del producto de la base, o null si aún no se elige. */
  base: string | null;
  /** Nombres de las bolas, de abajo hacia arriba. */
  bolas: readonly string[];
  encima: readonly string[];
  animar?: boolean;
  /** Si el texto de al lado ya lo nombra, el dibujo no se anuncia. */
  decorativo?: boolean;
}) {
  const id = useId().replace(/:/g, "");
  const cae = animar
    ? "animate-[caer_0.38s_var(--ease-suave)_both] [transform-box:fill-box]"
    : "";
  const gotea = animar
    ? "origin-top animate-[gotear_1.6s_0.35s_var(--ease-suave)_both] [transform-box:fill-box]"
    : "";
  const hundida = base === "Vasito" || base === "Canasta de galleta";
  // En vasito y canasta la primera bola se hunde un poco más.
  const primera = BOCA - R * 0.32 + (hundida ? 1 : 4);
  const centros = bolas
    .slice(0, 5)
    .map((_, i) => ({ x: 100 + DESVIO[i], y: primera - i * PASO }));
  const tope = centros.at(-1) ?? { x: 100, y: BOCA + 6 };
  const arriba = bolas.length > 0 ? tope.y - R + 4 : tope.y - 6;
  // El dibujo grande deja lugar fijo para 4 bolas y lo de encima (no salta
  // mientras se arma). El pequeño se encuadra a lo que realmente hay.
  const barquillos = encima.includes("Barquillos") && bolas.length > 0;
  const cima = arriba - (barquillos ? 70 : encima.length ? 38 : 8);
  const encuadre = animar
    ? "0 -60 200 320"
    : `${barquillos ? 28 : 42} ${Math.min(cima, 120)} ${barquillos ? 144 : 116} ${262 - Math.min(cima, 120)}`;
  const galleta = `url(#galleta-${id})`;
  const brillo = `url(#brillo-${id})`;
  const costado = `url(#costado-${id})`;

  /** Parte de adelante de la base: va encima de la primera bola. */
  const frente =
    base === "Vasito" ? (
      <g key="vasito-frente" className={cae}>
        <path
          d="M60 164 H140 L128 240 Q127 247 119 247 H81 Q73 247 72 240 Z"
          fill="#fff"
          stroke="#3b1f12"
          strokeOpacity=".14"
          strokeWidth="2"
        />
        <path d="M65 192 H135 L132 210 H68 Z" fill="#E81F76" />
        <path
          d="M60 164 H140 L128 240 Q127 247 119 247 H81 Q73 247 72 240 Z"
          fill={costado}
        />
        <rect
          x="56"
          y="158"
          width="88"
          height="10"
          rx="5"
          fill="#fff"
          stroke="#3b1f12"
          strokeOpacity=".14"
          strokeWidth="2"
        />
      </g>
    ) : base === "Canasta de galleta" ? (
      <g key="canasta-frente" className={cae}>
        <path
          d="M44 162 Q55 150 66 162 Q77 150 88 162 Q99 150 110 162 Q121 150 132 162 Q143 150 156 162 L134 230 Q131 239 120 239 L80 239 Q69 239 66 230 Z"
          fill={galleta}
        />
        <path
          d="M44 162 Q55 150 66 162 Q77 150 88 162 Q99 150 110 162 Q121 150 132 162 Q143 150 156 162 L134 230 Q131 239 120 239 L80 239 Q69 239 66 230 Z"
          fill={costado}
        />
        <path
          d="M44 162 Q55 150 66 162 Q77 150 88 162 Q99 150 110 162 Q121 150 132 162 Q143 150 156 162"
          fill="none"
          stroke="#b97f3c"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
    ) : null;

  return (
    <svg
      viewBox={encuadre}
      className="h-full w-full"
      role={decorativo ? undefined : "img"}
      aria-hidden={decorativo || undefined}
      aria-label={decorativo ? undefined : descripcion(base, bolas, encima)}
    >
      <defs>
        <pattern
          id={`galleta-${id}`}
          width="11"
          height="11"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(45)"
        >
          <rect width="11" height="11" fill="#dfa962" />
          <rect
            x="1.6"
            y="1.6"
            width="7.8"
            height="7.8"
            rx="1.2"
            fill="#e8b973"
          />
          <path d="M0 0H11M0 0V11" stroke="#b5793a" strokeWidth="2" />
        </pattern>
        {/* Luz desde arriba a la izquierda y sombra abajo a la derecha. */}
        <radialGradient id={`brillo-${id}`} cx="34%" cy="26%" r="78%">
          <stop offset="0" stopColor="#fff" stopOpacity=".6" />
          <stop offset=".35" stopColor="#fff" stopOpacity=".12" />
          <stop offset=".7" stopColor="#000" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".22" />
        </radialGradient>
        <linearGradient id={`costado-${id}`} x1="0" x2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".22" />
          <stop offset=".45" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity=".2" />
        </linearGradient>
      </defs>

      {/* Sombra en la mesa */}
      {base !== null && (
        <ellipse
          cx="100"
          cy="254"
          rx="40"
          ry="4"
          fill="#3b1f12"
          opacity=".12"
        />
      )}

      {/* Barquillos: detrás de las bolas, asomando por arriba. */}
      {encima.includes("Barquillos") && bolas.length > 0 && (
        <g key="barquillos" className={cae}>
          {[
            [-24, -18],
            [20, 14],
          ].map(([dx, giro]) => (
            <g key={dx} transform={`rotate(${giro} ${tope.x + dx} ${tope.y})`}>
              <rect
                x={tope.x + dx - 4}
                y={tope.y - 78}
                width="9"
                height="72"
                rx="4.5"
                fill="#ecc47c"
              />
              <path
                d={`M${tope.x + dx - 4} ${tope.y - 66} l9 -6 M${tope.x + dx - 4} ${tope.y - 50} l9 -6 M${tope.x + dx - 4} ${tope.y - 34} l9 -6`}
                stroke="#c9944a"
                strokeWidth="1.6"
              />
            </g>
          ))}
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
          <path
            d="M62 166 L138 166 L102 252 Q100 256 98 252 Z"
            fill={galleta}
          />
          <path
            d="M62 166 L138 166 L102 252 Q100 256 98 252 Z"
            fill={costado}
          />
          <rect x="57" y="158" width="86" height="13" rx="6.5" fill="#d09a52" />
          <rect x="57" y="158" width="86" height="13" rx="6.5" fill={costado} />
        </g>
      )}
      {/* Boca de la canasta o el vasito, por dentro (más oscura). */}
      {base === "Canasta de galleta" && (
        <ellipse cx="100" cy="160" rx="54" ry="8" fill="#9c6630" />
      )}
      {base === "Vasito" && (
        <ellipse cx="100" cy="162" rx="42" ry="6" fill="#e9e1d6" />
      )}

      {/* Bolas, de abajo hacia arriba */}
      {bolas.slice(0, 5).map((nombre, i) => {
        const c = centros[i];
        const color = colorDeSabor(nombre);
        const trocito = TROCITOS[nombreSabor(nombre)];
        const forma = formaBola(c.x, c.y, i);
        return (
          <g key={`${i}-${nombre}`} className={cae}>
            {/* Sombra que deja sobre la de abajo */}
            {i > 0 && (
              <ellipse
                cx={c.x}
                cy={c.y + R * 0.5}
                rx={R * 0.78}
                ry="5"
                fill="#000"
                opacity=".1"
              />
            )}
            <path d={forma} fill={color} />
            {trocito &&
              SEMILLAS.map(([dx, dy], k) => (
                <ellipse
                  key={`${dx}${dy}`}
                  cx={c.x + dx}
                  cy={c.y + dy}
                  rx={nombreSabor(nombre) === "ron pasas" ? 2.8 : 1.6}
                  ry={nombreSabor(nombre) === "ron pasas" ? 2 : 1.1}
                  fill={trocito}
                  opacity=".75"
                  transform={`rotate(${(k * 53) % 180} ${c.x + dx} ${c.y + dy})`}
                />
              ))}
            <path d={forma} fill={brillo} />
            <path
              d={lineaBorde(c.x, c.y)}
              fill="none"
              stroke="#000"
              strokeOpacity=".13"
              strokeWidth="1.6"
            />
            {/* reflejo */}
            <path
              d={`M${c.x - R * 0.62} ${c.y - R * 0.28} Q${c.x - R * 0.52} ${c.y - R * 0.74} ${c.x - R * 0.1} ${c.y - R * 0.82}`}
              fill="none"
              stroke="#fff"
              strokeOpacity=".55"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </g>
        );
      })}

      {frente}

      {/* Gotas: la bola de abajo se derrite sobre la base. */}
      {bolas.length > 0 && base !== null && (
        <g key={`gotas-${bolas[0]}`} fill={colorDeSabor(bolas[0])}>
          {(hundida
            ? [
                [80, 12],
                [114, 8],
              ]
            : [
                [79, 15],
                [96, 24],
                [119, 10],
              ]
          ).map(([x, largo]) => {
            const y = hundida
              ? base === "Vasito"
                ? 160
                : 157
              : centros[0].y + R * 0.3;
            return (
              <g key={x} className={gotea}>
                <path d={gota(x, y, largo)} />
                <path d={gota(x, y, largo)} fill={costado} />
              </g>
            );
          })}
        </g>
      )}
      {/* Y una gota de cada bola sobre la de abajo. */}
      {centros.slice(1).map((c, i) => (
        <path
          key={`gota-${i + 1}-${bolas[i + 1]}`}
          className={gotea}
          d={gota(c.x + (i % 2 === 0 ? 12 : -14), c.y + R * 0.3, 9, 6)}
          fill={colorDeSabor(bolas[i + 1])}
        />
      ))}

      {/* Lo de encima, sobre la bola de arriba */}
      {encima.map((nombre) => {
        const { x } = tope;
        if (SALSA[nombre]) {
          return (
            <g key={nombre} className={cae}>
              <path
                fill={SALSA[nombre]}
                d={`M${x - 28} ${arriba + 14} Q${x - 24} ${arriba - 8} ${x} ${arriba - 10} Q${x + 24} ${arriba - 8} ${x + 28} ${arriba + 14} L${x + 25} ${arriba + 30} Q${x + 21} ${arriba + 37} ${x + 18} ${arriba + 28} L${x + 12} ${arriba + 18} L${x + 6} ${arriba + 40} Q${x + 2} ${arriba + 47} ${x - 2} ${arriba + 39} L${x - 6} ${arriba + 20} L${x - 14} ${arriba + 31} Q${x - 18} ${arriba + 37} ${x - 21} ${arriba + 28} Z`}
              />
              <path
                d={`M${x - 16} ${arriba - 2} Q${x - 6} ${arriba - 7} ${x + 4} ${arriba - 6}`}
                stroke="#fff"
                strokeOpacity=".35"
                strokeWidth="3"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          );
        }
        if (nombre === "Crema chantilly") {
          return (
            <g
              key={nombre}
              className={cae}
              fill="#fffdf7"
              stroke="#3b1f12"
              strokeOpacity=".1"
              strokeWidth="1.2"
            >
              <path
                d={`M${x - 26} ${arriba + 2} Q${x} ${arriba + 14} ${x + 26} ${arriba + 2} Q${x + 22} ${arriba - 10} ${x} ${arriba - 9} Q${x - 22} ${arriba - 10} ${x - 26} ${arriba + 2} Z`}
              />
              <path
                d={`M${x - 19} ${arriba - 6} Q${x} ${arriba + 4} ${x + 19} ${arriba - 6} Q${x + 15} ${arriba - 18} ${x} ${arriba - 17} Q${x - 15} ${arriba - 18} ${x - 19} ${arriba - 6} Z`}
              />
              <path
                d={`M${x - 11} ${arriba - 14} Q${x} ${arriba - 7} ${x + 11} ${arriba - 14} Q${x + 7} ${arriba - 26} ${x + 1} ${arriba - 32} Q${x - 6} ${arriba - 24} ${x - 11} ${arriba - 14} Z`}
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
                      x={px - 3.5}
                      y={py - 3.5}
                      width="7.5"
                      height="7.5"
                      rx="1.8"
                      fill={["#e0383e", "#f7a23a", "#7cb342"][i % 3]}
                      transform={`rotate(${(i * 31) % 90} ${px} ${py})`}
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
