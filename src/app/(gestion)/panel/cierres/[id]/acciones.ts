"use server";

import { revalidatePath } from "next/cache";
import { liberarCaja } from "@/datos/cajas";
import { type DecisionCierre, revisarDescuadre } from "@/datos/revision";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo, textos } from "@/lib/acciones";
import { aCentavos, formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";

/**
 * Visto bueno (botón decision=si, con lo que se descuenta a cada persona)
 * o no (decision=no). Los montos llegan como «descuento:<usuarioId>» en
 * dólares.
 */
export async function revisarDescuadreAccion(
  turnoId: number,
  _: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("cierres:revisar");
  const valores = textos(formData);
  const decision: DecisionCierre =
    valores.decision === "descontar"
      ? "descontar"
      : valores.decision === "local"
        ? "local"
        : "visto_bueno";
  const descuentos: { usuarioId: string; montoCentavos: number }[] = [];
  const errores: Record<string, string> = {};
  if (decision === "descontar") {
    for (const [clave, valor] of Object.entries(valores)) {
      if (!clave.startsWith("descuento:")) continue;
      try {
        descuentos.push({
          usuarioId: clave.slice("descuento:".length),
          montoCentavos: aCentavos(valor || "0"),
        });
      } catch {
        errores[clave] = "Escribe un monto como 2 o 1,50.";
      }
    }
  }
  if (Object.keys(errores).length > 0)
    return {
      ok: false,
      mensaje: "Revisa los montos.",
      errores,
      valores,
      vez: Date.now(),
    };
  try {
    const r = await revisarDescuadre(db, {
      turnoId,
      decision,
      descuentos,
      nota: valores.nota,
      adminId: user.id,
    });
    revalidatePath("/panel", "layout");
    if (decision === "visto_bueno")
      return exito("Visto bueno: la diferencia quedó aceptada.");
    return exito(
      r.localCentavos > 0
        ? `Listo: el local pone ${formatearDolares(r.localCentavos)}.`
        : "Listo: el descuento quedó registrado.",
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
