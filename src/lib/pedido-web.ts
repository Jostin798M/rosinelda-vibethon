/**
 * El pedido que arma un cliente en el sitio viaja dentro de un enlace a la
 * caja: /panel/caja?pedido=12x2.15x1&entrega=retiro&para=2026-12-14T15:30
 * («para» solo si el cliente eligió día y hora).
 *
 * No se guarda en la base hasta que la caja lo cobra: el enlace lleva solo
 * productos y cantidades. Nombre y dirección del cliente van únicamente en
 * el mensaje de WhatsApp.
 */

export const ENTREGAS = {
  retiro: "Retiro en el local",
  domicilio: "A domicilio",
} as const;
export type Entrega = keyof typeof ENTREGAS;

export type LineaWeb = { productoId: number; cantidad: number };

const MAX_LINEAS = 30;
const MAX_CANTIDAD = 20;

export function codificarPedido(lineas: readonly LineaWeb[]) {
  return lineas.map((l) => `${l.productoId}x${l.cantidad}`).join(".");
}

/** Lee el parámetro sin confiar en él: ids y cantidades enteras y acotadas. */
export function decodificarPedido(texto: string | null | undefined) {
  const lineas: LineaWeb[] = [];
  for (const parte of (texto ?? "").split(".").slice(0, MAX_LINEAS)) {
    const m = /^(\d{1,9})x(\d{1,2})$/.exec(parte);
    if (!m) continue;
    const productoId = Number(m[1]);
    const cantidad = Math.min(MAX_CANTIDAD, Number(m[2]));
    if (cantidad < 1 || lineas.some((l) => l.productoId === productoId))
      continue;
    lineas.push({ productoId, cantidad });
  }
  return lineas;
}

export function esEntrega(x: unknown): x is Entrega {
  return x === "retiro" || x === "domicilio";
}

/**
 * «2026-12-14T15:30», hora de Ecuador, a milisegundos. Solo acepta una
 * hora futura (con 10 min de margen) y dentro de los próximos 8 días.
 */
export function leerPara(texto: unknown, ahora = Date.now()): number | null {
  if (typeof texto !== "string") return null;
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(texto)) return null;
  const ms = Date.parse(`${texto}:00-05:00`);
  if (Number.isNaN(ms)) return null;
  if (ms < ahora - 10 * 60_000 || ms > ahora + 8 * 86_400_000) return null;
  return ms;
}

/** Lo mismo que leerPara, para un valor ya en milisegundos. */
export function leerParaMs(ms: number, ahora = Date.now()): number | null {
  if (ms < ahora - 10 * 60_000 || ms > ahora + 8 * 86_400_000) return null;
  return ms;
}

/** «hoy 15:30», «mañana 10:00» o «lun 15 dic, 16:00», en hora de Ecuador. */
export function textoDePara(ms: number, ahora = Date.now()) {
  const dia = (x: number) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "America/Guayaquil" }).format(
      x,
    );
  const hora = new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(ms);
  if (dia(ms) === dia(ahora)) return `hoy ${hora}`;
  if (dia(ms) === dia(ahora + 86_400_000)) return `mañana ${hora}`;
  const fecha = new Intl.DateTimeFormat("es-EC", {
    timeZone: "America/Guayaquil",
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(ms);
  return `${fecha.replace(".", "")}, ${hora}`;
}

export function rutaDePedido(
  lineas: readonly LineaWeb[],
  entrega: Entrega,
  para?: string | null,
) {
  const p = para ? `&para=${encodeURIComponent(para)}` : "";
  return `/panel/caja?pedido=${codificarPedido(lineas)}&entrega=${entrega}${p}`;
}
