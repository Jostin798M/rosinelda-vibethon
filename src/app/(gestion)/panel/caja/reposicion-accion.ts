"use server";

import { revalidatePath } from "next/cache";
import { pedirReposicion } from "@/datos/avisos";
import { puestoDe } from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";

export type RespuestaReposicion =
  | { ok: true; veces: number }
  | { ok: false; mensaje: string };

/** Desde la caja: avisar a administración que hay que reponer un producto. */
export async function pedirReposicionAccion(
  productoId: number,
): Promise<RespuestaReposicion> {
  const { user } = await exigirPermiso("venta:crear");
  if (!Number.isSafeInteger(productoId))
    return { ok: false, mensaje: "Ese producto no existe." };
  try {
    const puesto = await puestoDe(db, user.id);
    const { veces } = await pedirReposicion(db, {
      productoId,
      quien: user.name,
      caja: puesto?.caja ?? null,
    });
    revalidatePath("/panel", "layout");
    return { ok: true, veces };
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return { ok: false, mensaje: e.message };
    throw e;
  }
}
