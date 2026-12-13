"use server";

import { revalidatePath } from "next/cache";
import { ErrorDeNegocio } from "@/datos/errores";
import { aprobarTransferenciaWeb } from "@/datos/pagos-web";
import { pedidosWebPendientes, rechazarPedidoWeb } from "@/datos/pedidos-web";
import { db } from "@/db";
import { exigirTurnoActual } from "@/lib/caja-actual";
import { exigirPermiso } from "@/lib/sesion";

/**
 * El cajero revisó el comprobante: se registra la venta en su turno y el
 * pedido pasa a preparación.
 */
export async function aprobarPedidoWebAccion(id: number) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Pedido no válido.");
  const { user } = await exigirPermiso("venta:crear");
  try {
    const turno = await exigirTurnoActual();
    await aprobarTransferenciaWeb(db, id, user.id, turno.id);
  } catch (e) {
    if (e instanceof ErrorDeNegocio)
      return { ok: false as const, mensaje: e.message };
    throw e;
  }
  revalidatePath("/panel", "layout");
  return { ok: true as const, pedidos: await pedidosWebPendientes(db) };
}

/** La caja no puede atender un pedido del sitio: el cliente ve el motivo. */
export async function rechazarPedidoWebAccion(id: number, motivo: string) {
  if (!Number.isSafeInteger(id) || id < 1) throw new Error("Pedido no válido.");
  const { user } = await exigirPermiso("venta:crear");
  try {
    await rechazarPedidoWeb(db, id, String(motivo ?? ""), user.id);
  } catch (e) {
    if (e instanceof ErrorDeNegocio)
      return { ok: false as const, mensaje: e.message };
    throw e;
  }
  revalidatePath("/panel/caja");
  return { ok: true as const, pedidos: await pedidosWebPendientes(db) };
}
