/** Fechas de los cierres, en hora de Ecuador. */
export const fechaHora = new Intl.DateTimeFormat("es-EC", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});
export const soloHora = new Intl.DateTimeFormat("es-EC", {
  hour: "numeric",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/** Filtros de la lista de cierres que se conservan al entrar y volver. */
const FILTROS = ["caja", "persona", "estado", "desde", "hasta", "pagina"];

/** Los filtros (solo los conocidos) como texto de búsqueda, sin «?». */
export function filtrosDeCierres(
  params: Record<string, string | undefined>,
): string {
  const q = new URLSearchParams();
  for (const k of FILTROS) {
    const v = params[k];
    if (v) q.set(k, v.slice(0, 60));
  }
  return q.toString();
}
