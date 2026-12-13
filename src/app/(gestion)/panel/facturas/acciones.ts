"use server";

import { revalidatePath } from "next/cache";
import { anularVenta } from "@/datos/ventas";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo } from "@/lib/acciones";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

export async function anularAccion(
  ventaId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(ventaId);
  const { user } = await exigirPermiso("factura:anular");
  try {
    await anularVenta(
      db,
      ventaId,
      String(formData.get("motivo") ?? ""),
      user.id,
    );
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel", "layout");
  return exito("Factura anulada. Los insumos volvieron a la bodega.");
}
