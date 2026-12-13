/**
 * Tiempo estimado de cada orden y su estado en la pantalla de
 * preparación. Funciones puras: las usan el servidor (al crear la orden)
 * y la pantalla (que recalcula el estado cada segundo).
 *
 * El estimado = trabajo de la orden + la cola que hay delante.
 * - Trabajo: el plato más largo completo, más la mitad de los demás
 *   (mientras una copa se arma, el café ya está saliendo).
 * - Cola: lo que les falta a las órdenes pendientes, repartido entre las
 *   personas que preparan a la vez.
 */

/** Segundos base para preparar uno, por categoría (slug). */
export const SEGUNDOS_POR_CATEGORIA: Record<string, number> = {
  copas: 240,
  conos: 60,
  sabores: 45,
  toppings: 20,
  fruteria: 180,
  bebidas: 120,
  cafeteria: 120,
  dulces: 360,
  "para-comer": 300,
  tradicional: 240,
};
const SEGUNDOS_SIN_CATEGORIA = 180;
/** Cuántas personas preparan a la vez. */
export const ESTACIONES = 2;
const MINIMO = 90;
const MAXIMO = 45 * 60;

export function segundosDeCategoria(slug: string | null | undefined) {
  return (slug && SEGUNDOS_POR_CATEGORIA[slug]) || SEGUNDOS_SIN_CATEGORIA;
}

/** Un producto suelto: el primero completo, los repetidos a la mitad. */
export function segundosDeLinea(base: number, cantidad: number) {
  return base + (base / 2) * Math.max(0, cantidad - 1);
}

/** Trabajo de una orden a partir de los segundos de cada plato. */
export function trabajoDeOrden(platos: number[]) {
  if (platos.length === 0) return 0;
  const largo = Math.max(...platos);
  const resto = platos.reduce((s, p) => s + p, 0) - largo;
  return largo + resto / 2;
}

/**
 * Desde cuándo corre el tiempo de una orden. Una programada empieza
 * cuando falta su estimado para la hora pedida (lista justo a tiempo);
 * las demás, al crearse.
 */
export function inicioDe(o: {
  creadoEn: number;
  estimadoSeg: number;
  programadaPara: number | null;
}) {
  if (o.programadaPara == null) return o.creadoEn;
  return Math.max(o.creadoEn, o.programadaPara - o.estimadoSeg * 1000);
}

/** Cuánto le falta a una orden pendiente (nunca negativo). */
export function restante(creadoEn: number, estimadoSeg: number, ahora: number) {
  return Math.max(0, estimadoSeg - (ahora - creadoEn) / 1000);
}

export function estimar(trabajoSeg: number, colaSeg: number) {
  const s = trabajoSeg + colaSeg / ESTACIONES;
  return Math.min(MAXIMO, Math.max(MINIMO, Math.round(s / 30) * 30));
}

export const ESTADOS_ORDEN = [
  "a-tiempo",
  "casi-listo",
  "atrasado",
  "listo",
] as const;
export type EstadoOrden = (typeof ESTADOS_ORDEN)[number];

export const NOMBRE_ESTADO: Record<EstadoOrden, string> = {
  "a-tiempo": "A tiempo",
  "casi-listo": "Casi listo",
  atrasado: "Atrasado",
  listo: "Listo",
};

/** Desde qué parte del estimado una orden pasa a «casi listo». */
export const UMBRAL_CASI = 0.7;

export function estadoDe(
  creadoEn: number,
  estimadoSeg: number,
  ahora: number,
  listoEn: number | null,
): EstadoOrden {
  if (listoEn != null) return "listo";
  const avance = (ahora - creadoEn) / 1000 / estimadoSeg;
  if (avance >= 1) return "atrasado";
  if (avance >= UMBRAL_CASI) return "casi-listo";
  return "a-tiempo";
}

/** Día en Ecuador (AAAA-MM-DD), para numerar las órdenes desde 1. */
export function diaEcuador(fecha: Date | number = Date.now()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guayaquil",
  }).format(fecha);
}
