/**
 * El pago de los pedidos que llegan del sitio. No hay efectivo:
 *
 * - Tarjeta: el cliente paga en el sitio con el datáfono simulado (no se
 *   escribe ni se guarda ningún dato de la tarjeta). Si se aprueba, la
 *   venta se registra al instante y el pedido pasa directo a preparación,
 *   para la hora que eligió; no espera en la bandeja de la caja.
 * - Transferencia: el cliente sube la foto del comprobante. El pedido
 *   espera en la bandeja hasta que el cajero mira el comprobante y lo
 *   aprueba (recién ahí se registra la venta) o lo rechaza con el motivo.
 */
import { and, eq } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { pedidoWeb, usuario } from "@/db/esquema";
import type { ResultadoDatafono } from "@/lib/pago-simulado";
import { ErrorDeNegocio } from "./errores";
import {
  crearPedidoWeb,
  type NuevoPedidoWeb,
  notaDePedidoWeb,
} from "./pedidos-web";
import { agruparLineas, cobrarPedido, cotizarPedido } from "./ventas";

/**
 * Quien registra las ventas pagadas en el sitio. No es una persona: no
 * tiene contraseña ni sale en Usuarios (queda como eliminado), pero las
 * ventas necesitan a alguien que las haya hecho.
 */
export const USUARIO_SITIO = "sitio-web";

async function usuarioDelSitio(db: DbOTx) {
  const ahora = new Date();
  await db
    .insert(usuario)
    .values({
      id: USUARIO_SITIO,
      name: "Sitio web",
      email: "sitio-web@rosinelda.invalid",
      role: "cajero",
      banned: true,
      banReason: "Usuario del sistema para los pagos del sitio.",
      eliminadoEn: ahora,
      createdAt: ahora,
      updatedAt: ahora,
    })
    .onConflictDoNothing();
  return USUARIO_SITIO;
}

/** El total a pagar (con IVA y promociones), calculado como en la caja. */
export async function totalAPagar(
  db: DbOTx,
  lineas: { productoId: number; cantidad: number }[],
) {
  return cotizarPedido(db, agruparLineas(lineas));
}

/** Las líneas guardadas, como las cobra la caja (con lo que no quiere). */
function lineasACobrar(lineas: (typeof pedidoWeb.$inferSelect)["lineas"]) {
  return lineas.map((l) => ({
    productoId: l.productoId,
    cantidad: l.cantidad,
    sin: l.sin?.length ? l.sin : null,
  }));
}

/**
 * Pago con tarjeta desde el sitio. Si el banco (simulado) lo rechaza o
 * algo falla, el pedido no queda guardado: el cliente puede intentar otra
 * vez o pagar por transferencia.
 */
export async function pagarPedidoWebConTarjeta(
  db: DbOTx,
  nuevo: Omit<NuevoPedidoWeb, "metodoPago" | "comprobanteUrl">,
  resultado: ResultadoDatafono,
) {
  const p = await crearPedidoWeb(db, { ...nuevo, metodoPago: "tarjeta" });
  const borrar = () =>
    db
      .delete(pedidoWeb)
      .where(and(eq(pedidoWeb.id, p.id), eq(pedidoWeb.estado, "recibido")));
  try {
    const [fila] = await db
      .select()
      .from(pedidoWeb)
      .where(eq(pedidoWeb.id, p.id));
    const r = await cobrarPedido(db, {
      pedidoRef: `web-${fila.clave}`,
      usuarioId: await usuarioDelSitio(db),
      lineas: lineasACobrar(fila.lineas),
      cliente: { tipo: "consumidor_final" },
      pago: { metodo: "tarjeta", resultado },
      entrega: fila.entrega,
      programadaPara: fila.programadaPara ? +fila.programadaPara : null,
      nota: notaDePedidoWeb(fila),
      pedidoWebId: fila.id,
    });
    if (!r.aprobado) {
      await borrar();
      return { ok: false as const, mensaje: `Pago rechazado: ${r.motivo}` };
    }
    await db
      .update(pedidoWeb)
      .set({ aPagarCentavos: r.totales.totalCentavos })
      .where(eq(pedidoWeb.id, fila.id));
    return {
      ok: true as const,
      clave: fila.clave,
      totalCentavos: r.totales.totalCentavos,
    };
  } catch (e) {
    await borrar();
    throw e;
  }
}

/** Transferencia: queda en la bandeja con su comprobante. */
export async function enviarPedidoWebConTransferencia(
  db: DbOTx,
  nuevo: Omit<NuevoPedidoWeb, "metodoPago">,
) {
  if (!nuevo.comprobanteUrl)
    throw new ErrorDeNegocio("Adjunta la foto del comprobante.");
  const { totalCentavos } = await totalAPagar(db, nuevo.lineas);
  return crearPedidoWeb(db, {
    ...nuevo,
    metodoPago: "transferencia",
    aPagarCentavos: totalCentavos,
  });
}

/**
 * El cajero vio el comprobante y lo aprueba: se registra la venta en su
 * turno y el pedido pasa a preparación. Si otra caja ya lo atendió, falla.
 */
export async function aprobarTransferenciaWeb(
  db: DbOTx,
  id: number,
  usuarioId: string,
  turnoId: number,
) {
  const [fila] = await db
    .select()
    .from(pedidoWeb)
    .where(and(eq(pedidoWeb.id, id), eq(pedidoWeb.estado, "recibido")));
  if (!fila) throw new ErrorDeNegocio("Este pedido ya se atendió.");
  if (fila.metodoPago !== "transferencia" || !fila.comprobanteUrl)
    throw new ErrorDeNegocio("Este pedido no tiene comprobante que aprobar.");
  const r = await cobrarPedido(db, {
    pedidoRef: `web-${fila.clave}`,
    usuarioId,
    turnoId,
    lineas: lineasACobrar(fila.lineas),
    cliente: { tipo: "consumidor_final" },
    pago: { metodo: "transferencia", comprobanteUrl: fila.comprobanteUrl },
    entrega: fila.entrega,
    programadaPara: fila.programadaPara ? +fila.programadaPara : null,
    nota: notaDePedidoWeb(fila),
    pedidoWebId: fila.id,
  });
  if (!r.aprobado) throw new ErrorDeNegocio(r.motivo);
  return r;
}
