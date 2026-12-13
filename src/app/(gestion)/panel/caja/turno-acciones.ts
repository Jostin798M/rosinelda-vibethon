"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import {
  abrirTurno,
  cerrarTurno,
  entrarATurno,
  esquemaMovimiento,
  mudarTurno,
  ocupanteDe,
  registrarMovimiento,
  trasladarEfectivo,
  turnoAbierto,
} from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import { enviarAvisoPush } from "@/datos/push";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { exigirTurnoActual } from "@/lib/caja-actual";
import { DENOMINACIONES } from "@/lib/cajas";
import { aCentavos } from "@/lib/dinero";
import { idsValidos } from "@/lib/ids";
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

/** Entrar a una caja que quedó abierta sin nadie (para seguir o cerrarla). */
export async function elegirCajaAccion(cajaId: number): Promise<EstadoAccion> {
  idsValidos(cajaId);
  const { user } = await exigirPermiso("venta:crear");
  try {
    const t = await turnoAbierto(db, cajaId);
    if (!t) throw new ErrorDeNegocio("Esa caja se cerró. Ábrela de nuevo.");
    await entrarATurno(db, { usuarioId: user.id, turnoId: t.id });
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel", "layout");
  return exito("Listo.");
}

/** Abre una caja libre con su fondo y deja al cajero en ella. */
export async function abrirCajaAccion(
  cajaId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(cajaId);
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const m = monto(valores.fondo ?? "", "fondo", valores);
  if (m.error) return m.error;
  try {
    const turnoId = await abrirTurno(db, {
      cajaId,
      fondoCentavos: m.centavos,
      usuarioId: user.id,
    });
    await entrarATurno(db, { usuarioId: user.id, turnoId });
  } catch (error) {
    return fallo(error, valores);
  }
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
  idsValidos(turnoId);
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const conteo: Record<string, unknown> = {};
  for (const d of DENOMINACIONES)
    conteo[d.clave] = valores[`d-${d.clave}`] || 0;
  try {
    const turno = await exigirTurnoActual();
    if (turno.id !== turnoId)
      throw new ErrorDeNegocio(
        "Cambiaste de caja mientras contabas. Vuelve a abrir el cierre.",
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
  // Si cerró con descuadre, avisa al teléfono de administración.
  after(() => enviarAvisoPush(db, { turnoId }).catch(() => {}));
  redirect(`/panel/cierres/${turnoId}?nuevo=1`);
}

/**
 * Cambiarse de caja: la única forma. El cajero se lleva su cajón (fondo,
 * ventas y efectivo) a la otra caja. Si está libre, la ocupa; si la usa
 * un compañero, se intercambian y cada uno sigue con su propio cajón.
 */
export async function cambiarmeDeCajaAccion(
  haciaCajaId: number,
  _p: EstadoAccion,
): Promise<EstadoAccion> {
  idsValidos(haciaCajaId);
  const { user } = await exigirPermiso("venta:crear");
  try {
    const t = await turnoAbierto(db, haciaCajaId);
    const con = t ? await ocupanteDe(db, t.id) : null;
    const r = await mudarTurno(db, { usuarioId: user.id, haciaCajaId });
    revalidatePath("/panel", "layout");
    return exito(
      r.intercambio
        ? `Listo: tu cajón está en ${r.hacia}${con ? ` y el de ${con.nombre.split(" ")[0]} en ${r.desde}` : ""}. Cada uno cuadra lo suyo.`
        : `Listo: tu cajón pasó de ${r.desde} a ${r.hacia}. ${r.desde} quedó libre.`,
    );
  } catch (error) {
    return fallo(error);
  }
}
