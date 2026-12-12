/**
 * Fechas de calendario de Ecuador (UTC−5, sin horario de verano) para los
 * campos <input type="date"> («2026-12-12»).
 */
const DESFASE_MS = 5 * 3_600_000;

/** «2026-12-12» de hoy (o de la fecha dada) en Ecuador. */
export function diaDeEcuador(fecha: Date | number = Date.now()) {
  return new Date(new Date(fecha).getTime() - DESFASE_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * El día escrito, en Ecuador, a la hora dada (por defecto mediodía).
 * null si el texto no es una fecha.
 */
export function deDiaDeEcuador(texto: string, hora = 12, minuto = 0) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto.trim());
  if (!m) return null;
  const f = new Date(
    Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hora, minuto) +
      DESFASE_MS,
  );
  return diaDeEcuador(f) === texto.trim() ? f : null;
}

/** Días enteros de calendario desde hoy hasta la fecha (negativo = ya pasó). */
export function diasHasta(fecha: Date, ahora: Date | number = Date.now()) {
  const a = Date.parse(diaDeEcuador(ahora));
  const b = Date.parse(diaDeEcuador(fecha));
  return Math.round((b - a) / 86_400_000);
}
