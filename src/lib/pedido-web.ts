/**
 * El pedido que arma un cliente en el sitio viaja dentro de un enlace a la
 * caja: /panel/caja?pedido=12x2.15x1&entrega=retiro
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

export function rutaDePedido(lineas: readonly LineaWeb[], entrega: Entrega) {
  return `/panel/caja?pedido=${codificarPedido(lineas)}&entrega=${entrega}`;
}
