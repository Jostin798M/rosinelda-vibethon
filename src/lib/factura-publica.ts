import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { renderSVG } from "uqr";
import { URL_SITIO } from "./sitio-url";

/**
 * Enlace con el que el cliente consulta su factura sin cuenta. Lleva el
 * id y una firma con el secreto del servidor: sin la firma no se puede
 * abrir otra factura cambiando el número.
 */
function firma(id: number) {
  const secreto = process.env.BETTER_AUTH_SECRET;
  if (!secreto) throw new Error("Falta BETTER_AUTH_SECRET.");
  return createHmac("sha256", secreto)
    .update(`factura:${id}`)
    .digest("base64url")
    .slice(0, 22);
}

export function claveDeFactura(id: number) {
  return `${id}-${firma(id)}`;
}

/** El id de la factura si la clave es válida; si no, null. */
export function idDeClave(clave: string): number | null {
  const m = /^(\d{1,10})-([\w-]{22})$/.exec(clave);
  if (!m) return null;
  const id = Number(m[1]);
  const esperada = Buffer.from(firma(id));
  const recibida = Buffer.from(m[2]);
  return timingSafeEqual(esperada, recibida) ? id : null;
}

export function enlaceDeFactura(id: number) {
  return `${URL_SITIO}/f/${claveDeFactura(id)}`;
}

/** El QR que va impreso en la factura, como SVG. */
export function qrDeFactura(id: number) {
  const enlace = enlaceDeFactura(id);
  return { enlace, svg: renderSVG(enlace, { border: 1 }) };
}
