"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  abrirTurno,
  cerrarTurno,
  entrarATurno,
  esquemaMovimiento,
  intercambiarCajas,
  mudarTurno,
  puestoDe,
  registrarMovimiento,
  trasladarEfectivo,
  turnoAbierto,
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
import { exigirTurnoActual } from "@/lib/caja-actual";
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
export async function elegirCajaAccion(cajaId: number): Promise<EstadoAccion> {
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
  redirect(`/panel/cierres/${turnoId}?nuevo=1`);
}

/**
 * Pasarse a otra caja. «destino» es «u:<id>» (alguien en otra caja) o
 * «c:<id>» (una caja libre). Modo «todo»: el cajón (turno con su dinero
 * y ventas) va con cada quien. Modo «puesto»: solo cambian las personas;
 * si alguien se lleva efectivo, se anota como traslado.
 */
export async function intercambiarAccion(
  destino: string,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const [tipo, id = ""] = destino.split(":");
  const modo = tipo === "c" || valores.modo !== "puesto" ? "todo" : "puesto";
  try {
    if (modo === "todo") {
      let haciaCajaId = Number(id);
      let con = "";
      if (tipo === "u") {
        const otro = await puestoDe(db, id);
        if (!otro)
          throw new ErrorDeNegocio(
            "La otra persona ya no está en una caja abierta.",
          );
        haciaCajaId = otro.cajaId;
        con = (await nombreDe(id)) ?? "";
      }
      const r = await mudarTurno(db, { usuarioId: user.id, haciaCajaId });
      revalidatePath("/panel", "layout");
      return exito(
        r.intercambio
          ? `Listo: tu cajón está en ${r.hacia}${con ? ` y el de ${con.split(" ")[0]} en ${r.desde}` : ""}. Cada uno cuadra lo suyo.`
          : `Listo: tu cajón pasó de ${r.desde} a ${r.hacia}.`,
      );
    }
    const llevo = monto(valores.llevo ?? "", "llevo", valores);
    if (llevo.error) return llevo.error;
    const trae = monto(valores.trae ?? "", "trae", valores);
    if (trae.error) return trae.error;
    const r = await intercambiarCajas(db, {
      usuarioId: user.id,
      conUsuarioId: id,
      llevoCentavos: llevo.centavos,
      traeCentavos: trae.centavos,
    });
    revalidatePath("/panel", "layout");
    return exito(
      `Listo: ahora estás en ${r.yoAhora} y ${r.otroNombre} en ${r.otroAhora}.`,
    );
  } catch (error) {
    return fallo(error, valores);
  }
}

async function nombreDe(id: string) {
  const u = await db.query.usuario.findFirst({
    where: (u, { eq }) => eq(u.id, id),
    columns: { name: true },
  });
  return u?.name;
}
