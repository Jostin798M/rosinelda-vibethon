"use server";

import { revalidatePath } from "next/cache";
import { liberarCaja } from "@/datos/cajas";
import { type DecisionCierre, revisarDescuadre } from "@/datos/revision";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo, textos } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

/**
 * Visto bueno (decision=visto_bueno: lo que faltó lo pone el local) o no
 * (decision=descontar: se descuenta entero a quien cerró la caja).
 */
export async function revisarDescuadreAccion(
  turnoId: number,
  _: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(turnoId);
  const { user } = await exigirPermiso("cierres:revisar");
  const valores = textos(formData);
  const decision: DecisionCierre =
    valores.decision === "descontar" ? "descontar" : "visto_bueno";
  try {
    const r = await revisarDescuadre(db, {
      turnoId,
      decision,
      nota: valores.nota,
      adminId: user.id,
    });
    revalidatePath("/panel", "layout");
    if (r.descontadoCentavos > 0)
      return exito(
        `Sin visto bueno: se descuentan ${formatearDolares(r.descontadoCentavos)} a quien cerró la caja.`,
      );
    return exito(
      r.localCentavos > 0
        ? `Visto bueno: el local pone ${formatearDolares(r.localCentavos)}.`
        : "Visto bueno: el sobrante quedó aceptado.",
    );
  } catch (error) {
    return fallo(error, valores);
  }
}

/**
 * Libera una caja abierta cuya persona se fue sin cerrarla: queda abierta
 * sin nadie, con su dinero, para que alguien entre y la cierre.
 */
export async function liberarCajaAccion(
  turnoId: number,
  _: EstadoAccion,
): Promise<EstadoAccion> {
  idsValidos(turnoId);
  await exigirPermiso("cierres:revisar");
  try {
    const nombre = await liberarCaja(db, turnoId);
    revalidatePath("/panel", "layout");
    return exito(
      `Listo: ${nombre.split(" ")[0]} ya no está en esta caja. Quien entre a ella puede cerrarla.`,
    );
  } catch (error) {
    return fallo(error);
  }
}
