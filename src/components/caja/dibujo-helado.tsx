import { useEffect, useRef, useState } from "react";

/**
 * Un helado armado, compuesto con fotos recortadas: la base (cono,
 * canasta o vasito), las bolas apiladas y lo de encima. Los recortes viven
 * en Vercel Blob (armador/), se generaron con IA y se recortaron a mano.
 *
 * Se arma dentro de un SVG solo para encuadrar: cada capa es una foto
 * (<image>), y el viewBox se ajusta a lo que hay, así el mismo dibujo sirve
 * grande en el armador y pequeño en el pedido. Cada capa nueva cae a su
 * lugar.
 */

const MEDIOS = process.env.NEXT_PUBLIC_MEDIOS_URL ?? "";
/** Sube al cambiar los recortes en Blob (mismos nombres, otra versión). */
const VERSION = 2;

/** Color de cada sabor, para los detalles que no son foto. */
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

const nombreSabor = (nombre: string) =>
  nombre.replace(/^Bola de /i, "").toLowerCase();

export function colorDeSabor(nombre: string) {
  return SABOR[nombreSabor(nombre)] ?? "#f2c4d6";
}

/** «Tomate de árbol» → «tomate-de-arbol». */
const slug = (texto: string) =>
  texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-");

/** Nombre del producto → archivo del recorte. */
const RECORTE: Record<string, string> = {
  Cono: "cono",
  "Canasta de galleta": "canasta",
  Vasito: "vasito",
  "Crema chantilly": "chantilly",
  Grageas: "grageas",
  "Fruta picada": "fruta-picada",
  "Queso rallado": "queso-rallado",
  Barquillos: "barquillos",
  "Salsa de chocolate": "salsa-chocolate",
  "Salsa de mora": "salsa-mora",
  Nutella: "nutella",
};

function archivoDe(nombre: string) {
  if (RECORTE[nombre]) return RECORTE[nombre];
  if (/^Bola de /i.test(nombre)) return `bola-${slug(nombreSabor(nombre))}`;
  return null;
}

/** Foto recortada de un producto del armador, o null si no tiene. */
export function urlRecorte(nombre: string) {
  const archivo = archivoDe(nombre);
  return archivo && MEDIOS
    ? `${MEDIOS}/armador/${archivo}.webp?v=${VERSION}`
    : null;
}

/** Proporción alto/ancho de cada recorte (para ubicarlos sin medirlos). */
const ALTO: Record<string, number> = {
  cono: 640 / 339,
  canasta: 490 / 640,
  vasito: 603 / 611,
  barquillos: 522 / 640,
  chantilly: 640 / 602,
  "fruta-picada": 559 / 640,
  grageas: 511 / 640,
  "queso-rallado": 567 / 640,
  "salsa-chocolate": 419 / 539,
  "salsa-mora": 410 / 557,
  nutella: 456 / 581,
  "grageas-encima": 320 / 640,
  "queso-rallado-encima": 330 / 640,
  "fruta-picada-encima": 329 / 640,
};

/** Ancho de cada base y a qué altura se apoya la primera bola. */
/**
 * `hunde`: cuánto entra la primera bola en la base. En el cono, la curva de
 * abajo de la bola sube hacia los lados; con menos de 12 se veían las
 * esquinas del borde despegadas (medido con los recortes de cada sabor).
 */
const BASES: Record<
  string,
  { ancho: number; boca: number; hunde: number; frente?: boolean }
> = {
  cono: { ancho: 30, boca: 0.9, hunde: 12 },
  // En la canasta la bola se hunde: su parte de adelante (otro recorte)
  // se dibuja encima de la primera bola.
  canasta: { ancho: 78, boca: 0.36, hunde: 6, frente: true },
  // En el vasito la bola va encima, apoyada en el borde, sin taparla.
  vasito: { ancho: 60, boca: 1, hunde: 24 },
};

/**
 * Lo que va pegado a la bola de arriba (salsas y lo esparcido) sale de la
 * misma foto que una bola: ancho relativo a la bola y archivo.
 */
const CUBRE: Record<string, { ancho: number; archivo: string }> = {
  "salsa-chocolate": { ancho: 539 / 640, archivo: "salsa-chocolate" },
  "salsa-mora": { ancho: 557 / 640, archivo: "salsa-mora" },
  nutella: { ancho: 581 / 640, archivo: "nutella" },
  grageas: { ancho: 1, archivo: "grageas-encima" },
  "queso-rallado": { ancho: 1, archivo: "queso-rallado-encima" },
  "fruta-picada": { ancho: 1, archivo: "fruta-picada-encima" },
};
/** Salsas primero (cubren la bola), luego lo esparcido. */
const ORDEN_CUBRE = Object.keys(CUBRE);

/** El copo de crema: ancho y cuánto se hunde en la bola de arriba. */
const CREMA = { ancho: 30, hunde: 12 };

const BOLA = { ancho: 60, alto: 56 };
const PASO = 25;
const DESVIO = [0, -3, 3, -2, 2];
/**
 * Alto mínimo del dibujo grande (una base y una bola). Con más bolas o
 * toppings el marco crece y el helado se ve más chico, poco a poco.
 */
const ALTO_MINIMO = 118;
const MARGEN_ARRIBA = 14;

type Capa = {
  clave: string;
  archivo: string;
  x: number;
  /** Altura del borde de abajo, medida desde el piso. */
  y: number;
  ancho: number;
  alto: number;
  giro?: number;
  /** Se acomoda abajo y al centro de su caja (las bolas). */
  caja?: boolean;
};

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
  const cae = animar
    ? "animate-[caer_0.38s_var(--ease-suave)_both] [transform-box:fill-box]"
    : "";

  const atras: Capa[] = [];
  const capas: Capa[] = [];

  // Base
  const archivoBase = base ? archivoDe(base) : null;
  const datosBase = archivoBase ? BASES[archivoBase] : undefined;
  let apoyo = -2;
  /** Altura del borde de la base (para lo que va encima sin bolas). */
  let borde = 4;
  if (archivoBase && datosBase) {
    const alto = datosBase.ancho * ALTO[archivoBase];
    capas.push({
      clave: `base-${archivoBase}`,
      archivo: archivoBase,
      x: 50 - datosBase.ancho / 2,
      y: 0,
      ancho: datosBase.ancho,
      alto,
    });
    borde = alto * datosBase.boca + 4;
    apoyo = alto * datosBase.boca - datosBase.hunde;
  }

  // Bolas: la primera se apoya en la boca de la base y las demás encima
  const visibles = bolas.slice(0, 5);
  visibles.forEach((nombre, i) => {
    const archivo = archivoDe(nombre) ?? "bola-vainilla";
    capas.push({
      clave: `bola-${i}-${archivo}`,
      archivo,
      x: 50 - BOLA.ancho / 2 + DESVIO[i],
      y: apoyo + i * PASO,
      ancho: BOLA.ancho,
      alto: BOLA.alto,
      caja: true,
    });
  });
  if (archivoBase && datosBase?.frente) {
    const base0 = capas[0];
    capas.splice(1 + visibles.length, 0, {
      ...base0,
      clave: `frente-${archivoBase}`,
      archivo: `${archivoBase}-frente`,
    });
  }
  const arriba = visibles.length
    ? apoyo + (visibles.length - 1) * PASO + BOLA.alto
    : borde;
  const xArriba = 50 + DESVIO[Math.max(visibles.length - 1, 0)];

  // Encima: lo que cubre la bola (salsas, grageas, queso, fruta) y la crema
  const archivosEncima = encima
    .map((n) => archivoDe(n))
    .filter((a): a is string => a !== null);
  if (visibles.length) {
    for (const clave of ORDEN_CUBRE) {
      if (!archivosEncima.includes(clave)) continue;
      const { ancho: rel, archivo } = CUBRE[clave];
      const ancho = BOLA.ancho * rel;
      const alto = ancho * ALTO[archivo];
      capas.push({
        clave: `cubre-${archivo}`,
        archivo,
        x: xArriba - ancho / 2,
        y: arriba - alto - 1,
        ancho,
        alto,
      });
    }
  }
  if (archivosEncima.includes("chantilly")) {
    capas.push({
      clave: "chantilly",
      archivo: "chantilly",
      x: xArriba - CREMA.ancho / 2,
      y: arriba - CREMA.hunde,
      ancho: CREMA.ancho,
      alto: CREMA.ancho * ALTO.chantilly,
    });
  }
  // Los barquillos se clavan inclinados en la bola de arriba: van detrás
  // de ella, con la mitad de abajo escondida.
  if (archivosEncima.includes("barquillos") && visibles.length) {
    const ancho = 46;
    atras.push({
      clave: "barquillos",
      archivo: "barquillos",
      x: xArriba - 6,
      y: arriba - 14,
      ancho,
      alto: ancho * ALTO.barquillos,
      giro: -30,
    });
  }

  // Encuadre: grande con lugar fijo (no salta al armar); pequeño, justo
  const todas = [...atras, ...capas];
  const tope = Math.max(
    20,
    ...todas.map((c) => c.y + c.alto + (c.giro ? c.ancho * 0.4 : 0)),
  );
  const altoMeta = animar
    ? Math.max(ALTO_MINIMO, tope + MARGEN_ARRIBA)
    : tope + 2;
  const alto = useAltoSuave(altoMeta, animar);
  const ancho = animar ? 100 : 100;
  const izquierda = Math.min(0, ...todas.map((c) => c.x));
  const derecha = Math.max(ancho, ...todas.map((c) => c.x + c.ancho));

  const dibujar = (c: Capa) => {
    const href = MEDIOS
      ? `${MEDIOS}/armador/${c.archivo}.webp?v=${VERSION}`
      : "";
    // En el SVG la y crece hacia abajo: el piso está en y = alto.
    const yArriba = alto - c.y - c.alto;
    return (
      <g key={c.clave} className={cae}>
        <image
          href={href}
          x={c.x}
          y={yArriba}
          width={c.ancho}
          height={c.alto}
          preserveAspectRatio={c.caja ? "xMidYMax meet" : "xMidYMid meet"}
          transform={
            c.giro
              ? `rotate(${c.giro} ${c.x + c.ancho / 2} ${yArriba + c.alto / 2})`
              : undefined
          }
        />
      </g>
    );
  };

  return (
    <svg
      viewBox={`${izquierda} 0 ${derecha - izquierda} ${alto}`}
      className="h-full w-full overflow-visible"
      preserveAspectRatio="xMidYMax meet"
      role={decorativo ? undefined : "img"}
      aria-hidden={decorativo || undefined}
      aria-label={decorativo ? undefined : descripcion(base, bolas, encima)}
    >
      {!archivoBase && !visibles.length && animar && (
        // Aún sin base: la silueta del cono, apenas visible
        <image
          href={MEDIOS ? `${MEDIOS}/armador/cono.webp?v=${VERSION}` : ""}
          x={35}
          y={alto - 30 * ALTO.cono}
          width={30}
          height={30 * ALTO.cono}
          opacity={0.18}
        />
      )}
      {atras.map(dibujar)}
      {capas.map(dibujar)}
    </svg>
  );
}

/**
 * El marco cambia de tamaño en ~0,35 s en vez de saltar (un viewBox no se
 * anima con CSS). Si la persona pidió menos movimiento, cambia al instante.
 */
function useAltoSuave(meta: number, animar: boolean) {
  const [alto, setAlto] = useState(meta);
  const actual = useRef(meta);
  useEffect(() => {
    const desde = actual.current;
    if (
      !animar ||
      desde === meta ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      actual.current = meta;
      setAlto(meta);
      return;
    }
    const inicio = performance.now();
    let cuadro = 0;
    const paso = (t: number) => {
      const k = Math.min(1, (t - inicio) / 350);
      const suave = 1 - (1 - k) ** 3;
      actual.current = desde + (meta - desde) * suave;
      setAlto(actual.current);
      if (k < 1) cuadro = requestAnimationFrame(paso);
    };
    cuadro = requestAnimationFrame(paso);
    return () => cancelAnimationFrame(cuadro);
  }, [meta, animar]);
  return animar ? alto : meta;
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
