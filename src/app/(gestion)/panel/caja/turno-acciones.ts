"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  abrirTurno,
  cerrarTurno,
  esquemaMovimiento,
  registrarMovimiento,
  trasladarEfectivo,
} from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { exigirTurnoActual, fijarCajaActual } from "@/lib/caja-actual";
import { DENOMINACIONES } from "@/lib/cajas";
import { aCentavos } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";

function monto(texto: string, campo: string, valores: Record<string, string>) {
  try {
    return { centavos: aCentavos(texto || "0") };
  } catch {
    return {
      error: {
        ok: false,
        mensaje: "Revisa los campos marcados.",
        errores: { [campo]: "Escribe un monto como 20 o 12,50." },
        valores,
        vez: Date.now(),
      } satisfies EstadoAccion,
    };
  }
}

/** «Estoy en esta caja» (ya abierta). */
export async function elegirCajaAccion(cajaId: number) {
  await exigirPermiso("venta:crear");
  await fijarCajaActual(cajaId);
  revalidatePath("/panel/caja", "layout");
}

/** Abre la caja con su fondo y la deja como la de este dispositivo. */
export async function abrirCajaAccion(
  cajaId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const m = monto(valores.fondo ?? "", "fondo", valores);
  if (m.error) return m.error;
  try {
    await abrirTurno(db, {
      cajaId,
      fondoCentavos: m.centavos,
      usuarioId: user.id,
    });
  } catch (error) {
    return fallo(error, valores);
  }
  await fijarCajaActual(cajaId);
  revalidatePath("/panel", "layout");
  return exito("Caja abierta.");
}

/** Entrada, salida o traslado de efectivo de la caja actual. */
export async function movimientoAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const r = esquemaMovimiento.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  const m = monto(r.data.monto, "monto", valores);
  if (m.error) return m.error;
  try {
    const turno = await exigirTurnoActual();
    if (r.data.tipo === "traslado") {
      const destino = Number(r.data.destino);
      if (!destino) {
        return {
          ok: false,
          mensaje: "Revisa los campos marcados.",
          errores: { destino: "Elige a qué caja lo llevas." },
          valores,
          vez: Date.now(),
        };
      }
      const hacia = await trasladarEfectivo(db, {
        desdeTurnoId: turno.id,
        haciaCajaId: destino,
        montoCentavos: m.centavos,
        motivo: r.data.motivo,
        usuarioId: user.id,
      });
      revalidatePath("/panel", "layout");
      return exito(`Efectivo llevado a ${hacia.caja}.`);
    }
    await registrarMovimiento(db, {
      turnoId: turno.id,
      tipo: r.data.tipo,
      montoCentavos: m.centavos,
      motivo: r.data.motivo,
      usuarioId: user.id,
    });
  } catch (error) {
    return fallo(error, valores);
  }
  revalidatePath("/panel", "layout");
  return exito(
    r.data.tipo === "entrada" ? "Entrada registrada." : "Salida registrada.",
  );
}

/** Cierra la caja actual con el conteo del efectivo. */
export async function cerrarCajaAccion(
  turnoId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const conteo: Record<string, unknown> = {};
  for (const d of DENOMINACIONES)
    conteo[d.clave] = valores[`d-${d.clave}`] || 0;
  try {
    const turno = await exigirTurnoActual();
    if (turno.id !== turnoId)
      throw new ErrorDeNegocio(
        "Cambiaste de caja en otra pestaña. Vuelve a abrir el cierre.",
      );
    await cerrarTurno(db, {
      turnoId,
      conteo,
      nota: valores.nota,
      usuarioId: user.id,
    });
  } catch (error) {
    return fallo(error, valores);
  }
  revalidatePath("/panel", "layout");
  redirect(`/panel/cierres/${turnoId}?nuevo=1`);
}
