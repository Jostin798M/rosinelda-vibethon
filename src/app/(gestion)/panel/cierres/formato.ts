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
