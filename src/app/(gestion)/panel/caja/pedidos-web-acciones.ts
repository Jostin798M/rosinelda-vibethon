"use server";

import { revalidatePath } from "next/cache";
import { ErrorDeNegocio } from "@/datos/errores";
import { pedidosWebPendientes, rechazarPedidoWeb } from "@/datos/pedidos-web";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";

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
