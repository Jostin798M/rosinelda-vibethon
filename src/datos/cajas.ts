/**
 * Cajas y cuadre de caja.
 *
 * Administración decide cuántas cajas hay. El cajero elige en cuál está,
 * la abre con un fondo y cobra; cada venta queda en el turno de esa caja.
 * Si se cambia de caja llevando el efectivo, lo registra como traslado.
 * Al cerrar cuenta el dinero y se compara con lo esperado:
 *
 *   esperado = fondo + ventas en efectivo + entradas − salidas
 *
 * Las ventas anuladas no cuentan. Tarjeta y transferencia se muestran
 * aparte: no están en el cajón.
 */
import { and, asc, count, desc, eq, inArray, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import { z } from "zod";
import type { DbOTx } from "@/db/conexion";
import {
  caja,
  cambioPuesto,
  movimientoCaja,
  pago,
  puestoCaja,
  type TipoMovimientoCaja,
  trasladoTurno,
  turnoCaja,
  usuario,
  venta,
} from "@/db/esquema";
import { type Conteo, limpiarConteo, totalDelConteo } from "@/lib/cajas";
import { formatearDolares } from "@/lib/dinero";
import { avisarDescuadre } from "./avisos";
import { ErrorDeNegocio, esValorRepetido } from "./errores";

// ── Cajas (administración) ─────────────────────────────────────────────

export const esquemaCaja = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, "Ponle un nombre (Caja 1, Mostrador…).")
    .max(40, "Máximo 40 letras."),
});

/** Cajas con su turno abierto (si lo tienen) y quién lo abrió. */
export async function listarCajas(
  db: DbOTx,
  { soloActivas = false }: { soloActivas?: boolean } = {},
) {
  const filas = await db
    .select({
      id: caja.id,
      nombre: caja.nombre,
      activa: caja.activa,
      turnoId: turnoCaja.id,
      abiertoEn: turnoCaja.abiertoEn,
      abiertoPor: usuario.name,
      fondoCentavos: turnoCaja.fondoCentavos,
    })
    .from(caja)
    .leftJoin(
      turnoCaja,
      and(eq(turnoCaja.cajaId, caja.id), eq(turnoCaja.estado, "abierto")),
    )
    .leftJoin(usuario, eq(usuario.id, turnoCaja.abiertoPor))
    .where(soloActivas ? eq(caja.activa, true) : undefined)
    .orderBy(asc(caja.orden), asc(caja.id));
  const turnos = filas.flatMap((f) => (f.turnoId !== null ? [f.turnoId] : []));
  const puestos =
    turnos.length > 0
      ? await db
          .select({ turnoId: puestoCaja.turnoId, nombre: usuario.name })
          .from(puestoCaja)
          .innerJoin(usuario, eq(usuario.id, puestoCaja.usuarioId))
          .where(inArray(puestoCaja.turnoId, turnos))
          .orderBy(asc(usuario.name))
      : [];
  return filas.map((f) => ({
    /** Quién atiende ahora esta caja. */
    cajeros: puestos
      .filter((p) => p.turnoId === f.turnoId)
      .map((p) => p.nombre),
    id: f.id,
    nombre: f.nombre,
    activa: f.activa,
    turno:
      f.turnoId !== null && f.abiertoEn
        ? {
            id: f.turnoId,
            abiertoEn: f.abiertoEn,
            abiertoPor: f.abiertoPor ?? "—",
            fondoCentavos: f.fondoCentavos ?? 0,
          }
        : null,
  }));
}

export type CajaConTurno = Awaited<ReturnType<typeof listarCajas>>[number];

export async function crearCaja(db: DbOTx, nombre: string) {
  const [ultima] = await db
    .select({ orden: sql<number>`coalesce(max(${caja.orden}), 0)` })
    .from(caja);
  try {
    const [c] = await db
      .insert(caja)
      .values({ nombre, orden: Number(ultima?.orden ?? 0) + 1 })
      .returning({ id: caja.id });
    return c.id;
  } catch (error) {
    if (esValorRepetido(error))
      throw new ErrorDeNegocio(`Ya hay una caja llamada «${nombre}».`);
    throw error;
  }
}

export async function renombrarCaja(db: DbOTx, id: number, nombre: string) {
  try {
    await db.update(caja).set({ nombre }).where(eq(caja.id, id));
  } catch (error) {
    if (esValorRepetido(error))
      throw new ErrorDeNegocio(`Ya hay una caja llamada «${nombre}».`);
    throw error;
  }
}

async function exigirCajaCerrada(db: DbOTx, id: number, accion: string) {
  const [abierto] = await db
    .select({ id: turnoCaja.id })
    .from(turnoCaja)
    .where(and(eq(turnoCaja.cajaId, id), eq(turnoCaja.estado, "abierto")));
  if (abierto)
    throw new ErrorDeNegocio(
      `La caja está abierta. Ciérrala antes de ${accion}.`,
    );
}

export async function cambiarActivaCaja(
  db: DbOTx,
  id: number,
  activa: boolean,
) {
  if (!activa) await exigirCajaCerrada(db, id, "pausarla");
  await db.update(caja).set({ activa }).where(eq(caja.id, id));
}

/** Se borra solo si nunca se abrió; si tiene cierres, se pausa. */
export async function quitarCaja(db: DbOTx, id: number) {
  await exigirCajaCerrada(db, id, "quitarla");
  const [usada] = await db
    .select({ n: count() })
    .from(turnoCaja)
    .where(eq(turnoCaja.cajaId, id));
  if ((usada?.n ?? 0) > 0) {
    throw new ErrorDeNegocio(
      "Esta caja tiene cierres guardados: no se puede borrar, pero sí pausar.",
    );
  }
  const [{ n: total }] = await db.select({ n: count() }).from(caja);
  if (total <= 1) throw new ErrorDeNegocio("Debe quedar al menos una caja.");
  await db.delete(caja).where(eq(caja.id, id));
}

// ── Turnos ─────────────────────────────────────────────────────────────

/** El turno abierto de una caja, o null. */
export async function turnoAbierto(db: DbOTx, cajaId: number) {
  const [t] = await db
    .select({
      id: turnoCaja.id,
      cajaId: turnoCaja.cajaId,
      caja: caja.nombre,
      fondoCentavos: turnoCaja.fondoCentavos,
      abiertoEn: turnoCaja.abiertoEn,
    })
    .from(turnoCaja)
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .where(and(eq(turnoCaja.cajaId, cajaId), eq(turnoCaja.estado, "abierto")));
  return t ?? null;
}

/**
 * Abre la caja con un fondo. Si alguien más ya la abrió (dos cajeros a la
 * vez), no es un error: se usa ese turno.
 */
export async function abrirTurno(
  db: DbOTx,
  {
    cajaId,
    fondoCentavos,
    usuarioId,
  }: { cajaId: number; fondoCentavos: number; usuarioId: string },
): Promise<number> {
  if (!Number.isSafeInteger(fondoCentavos) || fondoCentavos < 0)
    throw new ErrorDeNegocio("El fondo no puede ser negativo.");
  const [c] = await db
    .select({ activa: caja.activa })
    .from(caja)
    .where(eq(caja.id, cajaId));
  if (!c) throw new ErrorDeNegocio("Esa caja ya no existe.");
  if (!c.activa) throw new ErrorDeNegocio("Esa caja está pausada. Elige otra.");
  const previo = await turnoAbierto(db, cajaId);
  if (previo) return previo.id;
  try {
    const [t] = await db
      .insert(turnoCaja)
      .values({ cajaId, fondoCentavos, abiertoPor: usuarioId })
      .returning({ id: turnoCaja.id });
    return t.id;
  } catch (error) {
    if (esValorRepetido(error)) {
      const t = await turnoAbierto(db, cajaId);
      if (t) return t.id;
    }
    throw error;
  }
}

async function exigirTurnoAbierto(db: DbOTx, turnoId: number) {
  const [t] = await db
    .select({ estado: turnoCaja.estado, caja: caja.nombre })
    .from(turnoCaja)
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .where(eq(turnoCaja.id, turnoId));
  if (!t) throw new ErrorDeNegocio("Ese turno de caja no existe.");
  if (t.estado !== "abierto")
    throw new ErrorDeNegocio(
      `${t.caja} ya se cerró. Ábrela de nuevo para seguir.`,
    );
  return t;
}

export const esquemaMovimiento = z.object({
  tipo: z.enum(["entrada", "salida", "traslado"], "Elige qué movimiento es."),
  monto: z.string().trim().min(1, "Escribe el monto."),
  motivo: z.string().trim().max(120, "Máximo 120 letras."),
  destino: z.string().optional(),
});

/** Entrada o salida de efectivo que no es venta (proveedor, retiro…). */
export async function registrarMovimiento(
  db: DbOTx,
  datos: {
    turnoId: number;
    tipo: TipoMovimientoCaja;
    montoCentavos: number;
    motivo: string;
    usuarioId: string;
  },
) {
  if (!Number.isSafeInteger(datos.montoCentavos) || datos.montoCentavos <= 0)
    throw new ErrorDeNegocio("El monto debe ser mayor que cero.");
  if (!datos.motivo.trim())
    throw new ErrorDeNegocio("Escribe el motivo (pago a proveedor, cambio…).");
  await exigirTurnoAbierto(db, datos.turnoId);
  if (datos.tipo === "salida")
    await exigirAlcance(db, datos.turnoId, datos.montoCentavos);
  await db.insert(movimientoCaja).values(datos);
}

async function exigirAlcance(db: DbOTx, turnoId: number, monto: number) {
  const r = await resumenDeTurno(db, turnoId);
  if (monto > r.esperadoCentavos) {
    throw new ErrorDeNegocio(
      `En esta caja debería haber ${formatearDolares(r.esperadoCentavos)} en efectivo: no alcanza para sacar ${formatearDolares(monto)}.`,
    );
  }
}

/**
 * Lleva efectivo de una caja abierta a otra (por ejemplo, el cajero se
 * cambia de caja con lo cobrado). Sale de una y entra a la otra a la vez.
 */
export async function trasladarEfectivo(
  db: DbOTx,
  datos: {
    desdeTurnoId: number;
    haciaCajaId: number;
    montoCentavos: number;
    motivo?: string;
    usuarioId: string;
  },
) {
  return db.transaction(async (tx) => {
    const hacia = await turnoAbierto(tx, datos.haciaCajaId);
    if (!hacia)
      throw new ErrorDeNegocio(
        "La otra caja está cerrada. Ábrela primero para llevarle el efectivo.",
      );
    await moverEntreTurnos(tx, { ...datos, haciaTurnoId: hacia.id });
    return hacia;
  });
}

/** Sale de un turno y entra al otro (ya dentro de una transacción). */
async function moverEntreTurnos(
  tx: DbOTx,
  datos: {
    desdeTurnoId: number;
    haciaTurnoId: number;
    montoCentavos: number;
    motivo?: string;
    usuarioId: string;
  },
) {
  if (!Number.isSafeInteger(datos.montoCentavos) || datos.montoCentavos <= 0)
    throw new ErrorDeNegocio("El monto debe ser mayor que cero.");
  if (datos.haciaTurnoId === datos.desdeTurnoId)
    throw new ErrorDeNegocio("Elige otra caja.");
  const desde = await exigirTurnoAbierto(tx, datos.desdeTurnoId);
  const hacia = await exigirTurnoAbierto(tx, datos.haciaTurnoId);
  await exigirAlcance(tx, datos.desdeTurnoId, datos.montoCentavos);
  const nota = datos.motivo?.trim();
  await tx.insert(movimientoCaja).values([
    {
      turnoId: datos.desdeTurnoId,
      tipo: "salida",
      montoCentavos: datos.montoCentavos,
      motivo: `Traslado a ${hacia.caja}${nota ? `: ${nota}` : ""}`,
      otroTurnoId: datos.haciaTurnoId,
      usuarioId: datos.usuarioId,
    },
    {
      turnoId: datos.haciaTurnoId,
      tipo: "entrada",
      montoCentavos: datos.montoCentavos,
      motivo: `Traslado desde ${desde.caja}${nota ? `: ${nota}` : ""}`,
      otroTurnoId: datos.desdeTurnoId,
      usuarioId: datos.usuarioId,
    },
  ]);
}

// ── Puestos: en qué caja está cada cajero ──────────────────────────────

/** La caja abierta donde está este cajero, o null. */
export async function puestoDe(db: DbOTx, usuarioId: string) {
  const [p] = await db
    .select({
      turnoId: turnoCaja.id,
      cajaId: turnoCaja.cajaId,
      caja: caja.nombre,
      desde: puestoCaja.desde,
    })
    .from(puestoCaja)
    .innerJoin(turnoCaja, eq(turnoCaja.id, puestoCaja.turnoId))
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .where(
      and(eq(puestoCaja.usuarioId, usuarioId), eq(turnoCaja.estado, "abierto")),
    );
  return p ?? null;
}

/** El cajero pasa a esta caja (abierta). Queda en el historial. */
export async function entrarATurno(
  db: DbOTx,
  { usuarioId, turnoId }: { usuarioId: string; turnoId: number },
) {
  await exigirTurnoAbierto(db, turnoId);
  const antes = await puestoDe(db, usuarioId);
  if (antes?.turnoId === turnoId) return;
  await db
    .insert(puestoCaja)
    .values({ usuarioId, turnoId, desde: new Date() })
    .onConflictDoUpdate({
      target: puestoCaja.usuarioId,
      set: { turnoId, desde: new Date() },
    });
  await db.insert(cambioPuesto).values({
    usuarioId,
    turnoId,
    desdeTurnoId: antes?.turnoId ?? null,
    motivo: "entra",
  });
}

/** Ventas de una persona en un turno (cantidad y total). */
async function ventasDe(db: DbOTx, usuarioId: string, turnoId: number) {
  const [r] = await db
    .select({
      ventas: count(),
      total: sql<number>`coalesce(sum(${venta.totalCentavos}), 0)`,
    })
    .from(venta)
    .where(
      and(
        eq(venta.usuarioId, usuarioId),
        eq(venta.turnoId, turnoId),
        eq(venta.estado, "completada"),
      ),
    );
  return { ventas: r?.ventas ?? 0, totalCentavos: Number(r?.total ?? 0) };
}

/**
 * Para intercambiar: yo y los cajeros que están en otras cajas abiertas,
 * con su caja, desde cuándo y lo que han vendido ahí. (No se muestra el
 * efectivo esperado: se cuenta a ciegas al cerrar.)
 */
export async function cajerosParaIntercambio(db: DbOTx, usuarioId: string) {
  const filas = await db
    .select({
      usuarioId: puestoCaja.usuarioId,
      nombre: usuario.name,
      avatar: usuario.image,
      turnoId: turnoCaja.id,
      caja: caja.nombre,
      desde: puestoCaja.desde,
    })
    .from(puestoCaja)
    .innerJoin(turnoCaja, eq(turnoCaja.id, puestoCaja.turnoId))
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .innerJoin(usuario, eq(usuario.id, puestoCaja.usuarioId))
    .where(eq(turnoCaja.estado, "abierto"))
    .orderBy(asc(caja.orden), asc(usuario.name));
  const conDatos = await Promise.all(
    filas.map(async (f) => ({
      ...f,
      ...(await ventasDe(db, f.usuarioId, f.turnoId)),
    })),
  );
  const yo = conDatos.find((f) => f.usuarioId === usuarioId) ?? null;
  return {
    yo,
    otros: conDatos.filter(
      (f) => f.usuarioId !== usuarioId && f.turnoId !== yo?.turnoId,
    ),
  };
}

export type CajeroEnCaja = NonNullable<
  Awaited<ReturnType<typeof cajerosParaIntercambio>>["yo"]
>;

/**
 * Dos cajeros se cambian de caja a la vez. Si alguno se lleva efectivo
 * (lo que cobró, por ejemplo), se registra como traslado entre las dos
 * cajas, así ninguna queda descuadrada.
 */
export async function intercambiarCajas(
  db: DbOTx,
  datos: {
    usuarioId: string;
    conUsuarioId: string;
    /** Lo que yo me llevo a la otra caja. */
    llevoCentavos?: number;
    /** Lo que la otra persona trae a la mía. */
    traeCentavos?: number;
  },
) {
  if (datos.usuarioId === datos.conUsuarioId)
    throw new ErrorDeNegocio("Elige a otra persona.");
  return db.transaction(async (tx) => {
    const yo = await puestoDe(tx, datos.usuarioId);
    const otro = await puestoDe(tx, datos.conUsuarioId);
    if (!yo) throw new ErrorDeNegocio("No estás en ninguna caja abierta.");
    if (!otro)
      throw new ErrorDeNegocio(
        "La otra persona ya no está en una caja abierta.",
      );
    if (yo.turnoId === otro.turnoId)
      throw new ErrorDeNegocio("Ya están en la misma caja.");
    const nombres = await nombresDe(tx, [datos.usuarioId, datos.conUsuarioId]);
    const yoNombre = nombres.get(datos.usuarioId) ?? "";
    const otroNombre = nombres.get(datos.conUsuarioId) ?? "";

    // Primero el efectivo (con el saldo de antes del cambio).
    if (datos.llevoCentavos) {
      await moverEntreTurnos(tx, {
        desdeTurnoId: yo.turnoId,
        haciaTurnoId: otro.turnoId,
        montoCentavos: datos.llevoCentavos,
        motivo: `intercambio, ${yoNombre} se lo lleva`,
        usuarioId: datos.usuarioId,
      });
    }
    if (datos.traeCentavos) {
      await moverEntreTurnos(tx, {
        desdeTurnoId: otro.turnoId,
        haciaTurnoId: yo.turnoId,
        montoCentavos: datos.traeCentavos,
        motivo: `intercambio, ${otroNombre} se lo lleva`,
        usuarioId: datos.conUsuarioId,
      });
    }

    const ahora = new Date();
    await tx
      .update(puestoCaja)
      .set({ turnoId: otro.turnoId, desde: ahora })
      .where(eq(puestoCaja.usuarioId, datos.usuarioId));
    await tx
      .update(puestoCaja)
      .set({ turnoId: yo.turnoId, desde: ahora })
      .where(eq(puestoCaja.usuarioId, datos.conUsuarioId));
    await tx.insert(cambioPuesto).values([
      {
        usuarioId: datos.usuarioId,
        turnoId: otro.turnoId,
        desdeTurnoId: yo.turnoId,
        motivo: "intercambio",
        conUsuarioId: datos.conUsuarioId,
      },
      {
        usuarioId: datos.conUsuarioId,
        turnoId: yo.turnoId,
        desdeTurnoId: otro.turnoId,
        motivo: "intercambio",
        conUsuarioId: datos.usuarioId,
      },
    ]);
    return { yoAhora: otro.caja, otroAhora: yo.caja, otroNombre };
  });
}

/**
 * Cambiarse de caja «con todo»: el turno del cajero (fondo, ventas,
 * movimientos y efectivo) se muda a la otra caja, como quien se lleva su
 * cajón. Así el cuadre de cada persona sigue siendo suyo.
 *
 * - Si la caja de destino está libre, el turno simplemente se muda.
 * - Si tiene un turno abierto, los dos turnos se intercambian de caja: la
 *   otra persona se queda con su propio turno, ahora en mi caja de antes.
 *
 * Quien esté en cada turno se va con él (su puesto apunta al turno).
 */
export async function mudarTurno(
  db: DbOTx,
  { usuarioId, haciaCajaId }: { usuarioId: string; haciaCajaId: number },
) {
  return db.transaction(async (tx) => {
    const yo = await puestoDe(tx, usuarioId);
    if (!yo) throw new ErrorDeNegocio("No estás en ninguna caja abierta.");
    if (yo.cajaId === haciaCajaId)
      throw new ErrorDeNegocio(`Ya estás en ${yo.caja}.`);
    const [destino] = await tx
      .select({ id: caja.id, nombre: caja.nombre, activa: caja.activa })
      .from(caja)
      .where(eq(caja.id, haciaCajaId));
    if (!destino) throw new ErrorDeNegocio("Esa caja no existe.");
    if (!destino.activa)
      throw new ErrorDeNegocio(`${destino.nombre} está pausada.`);
    const otro = await turnoAbierto(tx, haciaCajaId);

    if (!otro) {
      await tx
        .update(turnoCaja)
        .set({ cajaId: haciaCajaId })
        .where(eq(turnoCaja.id, yo.turnoId));
    } else {
      // SQLite revisa el índice único (un turno abierto por caja) fila
      // por fila, así que el cruce pasa por una caja de paso que se
      // borra antes de terminar la transacción: nadie la llega a ver.
      const [paso] = await tx
        .insert(caja)
        .values({ nombre: `· paso ${yo.turnoId}-${Date.now()}`, activa: false })
        .returning({ id: caja.id });
      if (!paso) throw new Error("No se pudo preparar el intercambio.");
      await tx
        .update(turnoCaja)
        .set({ cajaId: paso.id })
        .where(eq(turnoCaja.id, yo.turnoId));
      await tx
        .update(turnoCaja)
        .set({ cajaId: yo.cajaId })
        .where(eq(turnoCaja.id, otro.id));
      await tx
        .update(turnoCaja)
        .set({ cajaId: haciaCajaId })
        .where(eq(turnoCaja.id, yo.turnoId));
      await tx.delete(caja).where(eq(caja.id, paso.id));
    }

    await tx.insert(trasladoTurno).values([
      {
        turnoId: yo.turnoId,
        desdeCajaId: yo.cajaId,
        haciaCajaId,
        conTurnoId: otro?.id ?? null,
        usuarioId,
      },
      ...(otro
        ? [
            {
              turnoId: otro.id,
              desdeCajaId: haciaCajaId,
              haciaCajaId: yo.cajaId,
              conTurnoId: yo.turnoId,
              usuarioId,
            },
          ]
        : []),
    ]);
    return { desde: yo.caja, hacia: destino.nombre, intercambio: !!otro };
  });
}

/** Dónde ha estado un turno: cada vez que se mudó de caja. */
export async function trasladosDeTurno(db: DbOTx, turnoId: number) {
  const desde = alias(caja, "desde");
  const hacia = alias(caja, "hacia");
  return db
    .select({
      id: trasladoTurno.id,
      desde: desde.nombre,
      hacia: hacia.nombre,
      intercambio:
        sql<boolean>`${trasladoTurno.conTurnoId} is not null`.mapWith(Boolean),
      quien: usuario.name,
      creadoEn: trasladoTurno.creadoEn,
    })
    .from(trasladoTurno)
    .innerJoin(desde, eq(desde.id, trasladoTurno.desdeCajaId))
    .innerJoin(hacia, eq(hacia.id, trasladoTurno.haciaCajaId))
    .innerJoin(usuario, eq(usuario.id, trasladoTurno.usuarioId))
    .where(eq(trasladoTurno.turnoId, turnoId))
    .orderBy(asc(trasladoTurno.creadoEn));
}

/** Lo que debería haber en la caja y lo cobrado por otros medios. */
export async function resumenDeTurno(db: DbOTx, turnoId: number) {
  const cambiaron = alias(usuario, "cambiaron");
  const [[t], porMetodo, movimientos, [anuladas], porCajero, cambios] =
    await Promise.all([
      db
        .select({
          id: turnoCaja.id,
          cajaId: turnoCaja.cajaId,
          caja: caja.nombre,
          estado: turnoCaja.estado,
          fondoCentavos: turnoCaja.fondoCentavos,
          abiertoEn: turnoCaja.abiertoEn,
          cerradoEn: turnoCaja.cerradoEn,
          esperadoCentavos: turnoCaja.esperadoCentavos,
          contadoCentavos: turnoCaja.contadoCentavos,
          conteo: turnoCaja.conteo,
          nota: turnoCaja.nota,
          abiertoPor: turnoCaja.abiertoPor,
          cerradoPor: turnoCaja.cerradoPor,
        })
        .from(turnoCaja)
        .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
        .where(eq(turnoCaja.id, turnoId)),
      db
        .select({
          metodo: pago.metodo,
          ventas: count(),
          total: sql<number>`coalesce(sum(${pago.montoCentavos}), 0)`,
        })
        .from(venta)
        .innerJoin(
          pago,
          and(eq(pago.ventaId, venta.id), eq(pago.estado, "aprobado")),
        )
        .where(and(eq(venta.turnoId, turnoId), eq(venta.estado, "completada")))
        .groupBy(pago.metodo),
      db
        .select({
          id: movimientoCaja.id,
          tipo: movimientoCaja.tipo,
          montoCentavos: movimientoCaja.montoCentavos,
          motivo: movimientoCaja.motivo,
          creadoEn: movimientoCaja.creadoEn,
          usuario: usuario.name,
        })
        .from(movimientoCaja)
        .innerJoin(usuario, eq(usuario.id, movimientoCaja.usuarioId))
        .where(eq(movimientoCaja.turnoId, turnoId))
        .orderBy(asc(movimientoCaja.creadoEn)),
      db
        .select({ n: count() })
        .from(venta)
        .where(and(eq(venta.turnoId, turnoId), eq(venta.estado, "anulada"))),
      // Lo que cobró cada cajero en esta caja.
      db
        .select({
          usuarioId: usuario.id,
          nombre: usuario.name,
          ventas: count(),
          total: sql<number>`coalesce(sum(${venta.totalCentavos}), 0)`,
        })
        .from(venta)
        .innerJoin(usuario, eq(usuario.id, venta.usuarioId))
        .where(and(eq(venta.turnoId, turnoId), eq(venta.estado, "completada")))
        .groupBy(usuario.id)
        .orderBy(asc(usuario.name)),
      // Quién entró a esta caja o salió de ella, y cuándo.
      db
        .select({
          id: cambioPuesto.id,
          nombre: usuario.name,
          motivo: cambioPuesto.motivo,
          entra: sql<number>`${cambioPuesto.turnoId} = ${turnoId}`,
          con: cambiaron.name,
          creadoEn: cambioPuesto.creadoEn,
        })
        .from(cambioPuesto)
        .innerJoin(usuario, eq(usuario.id, cambioPuesto.usuarioId))
        .leftJoin(cambiaron, eq(cambiaron.id, cambioPuesto.conUsuarioId))
        .where(
          sql`${cambioPuesto.turnoId} = ${turnoId} or ${cambioPuesto.desdeTurnoId} = ${turnoId}`,
        )
        .orderBy(asc(cambioPuesto.creadoEn), asc(cambioPuesto.id)),
    ]);
  if (!t) throw new ErrorDeNegocio("Ese turno de caja no existe.");
  const de = (m: string) => porMetodo.find((p) => p.metodo === m);
  const efectivo = Number(de("efectivo")?.total ?? 0);
  const entradas = movimientos
    .filter((m) => m.tipo === "entrada")
    .reduce((s, m) => s + m.montoCentavos, 0);
  const salidas = movimientos
    .filter((m) => m.tipo === "salida")
    .reduce((s, m) => s + m.montoCentavos, 0);
  // Abierto: se calcula ahora. Cerrado: el que se guardó al cerrar
  // (una anulación posterior no cambia un cierre ya hecho).
  const esperadoAhora = t.fondoCentavos + efectivo + entradas - salidas;
  const esperado =
    t.estado === "cerrado" && t.esperadoCentavos !== null
      ? t.esperadoCentavos
      : esperadoAhora;
  const nombres = await nombresDe(db, [t.abiertoPor, t.cerradoPor]);
  return {
    ...t,
    abiertoPor: nombres.get(t.abiertoPor) ?? "—",
    cerradoPor: t.cerradoPor ? (nombres.get(t.cerradoPor) ?? "—") : null,
    conteo: t.conteo ? (JSON.parse(t.conteo) as Conteo) : null,
    ventas: porMetodo.reduce((s, p) => s + p.ventas, 0),
    anuladas: anuladas?.n ?? 0,
    efectivoCentavos: efectivo,
    tarjetaCentavos: Number(de("tarjeta")?.total ?? 0),
    tarjetaVentas: de("tarjeta")?.ventas ?? 0,
    transferenciaCentavos: Number(de("transferencia")?.total ?? 0),
    transferenciaVentas: de("transferencia")?.ventas ?? 0,
    entradasCentavos: entradas,
    salidasCentavos: salidas,
    movimientos,
    cajeros: porCajero.map((c) => ({
      usuarioId: c.usuarioId,
      nombre: c.nombre,
      ventas: c.ventas,
      totalCentavos: Number(c.total),
    })),
    cambios: cambios.map((c) => ({ ...c, entra: Boolean(c.entra) })),
    esperadoCentavos: esperado,
    diferenciaCentavos:
      t.contadoCentavos !== null ? t.contadoCentavos - esperado : null,
  };
}

export type ResumenTurno = Awaited<ReturnType<typeof resumenDeTurno>>;

async function nombresDe(db: DbOTx, ids: (string | null)[]) {
  const validos = ids.filter((x): x is string => !!x);
  if (validos.length === 0) return new Map<string, string>();
  const filas = await db
    .select({ id: usuario.id, nombre: usuario.name })
    .from(usuario)
    .where(inArray(usuario.id, validos));
  return new Map(filas.map((f) => [f.id, f.nombre]));
}

/**
 * Cierra la caja con el conteo del efectivo. Si no cuadra, la nota es
 * obligatoria (qué pasó). Devuelve el resumen del cierre.
 */
export async function cerrarTurno(
  db: DbOTx,
  datos: {
    turnoId: number;
    conteo: Record<string, unknown>;
    nota?: string | null;
    usuarioId: string;
  },
) {
  let conteo: Conteo;
  try {
    conteo = limpiarConteo(datos.conteo);
  } catch (error) {
    throw new ErrorDeNegocio((error as Error).message);
  }
  const contado = totalDelConteo(conteo);
  const nota = datos.nota?.trim() || null;
  await db.transaction(async (tx) => {
    await exigirTurnoAbierto(tx, datos.turnoId);
    const r = await resumenDeTurno(tx, datos.turnoId);
    if (contado !== r.esperadoCentavos && !nota) {
      throw new ErrorDeNegocio(
        `No cuadra: ${contado > r.esperadoCentavos ? "sobran" : "faltan"} ${formatearDolares(Math.abs(contado - r.esperadoCentavos))}. Escribe qué pasó para poder cerrar.`,
      );
    }
    const cerrados = await tx
      .update(turnoCaja)
      .set({
        estado: "cerrado",
        cerradoPor: datos.usuarioId,
        cerradoEn: new Date(),
        esperadoCentavos: r.esperadoCentavos,
        contadoCentavos: contado,
        conteo: JSON.stringify(conteo),
        nota,
      })
      .where(
        and(eq(turnoCaja.id, datos.turnoId), eq(turnoCaja.estado, "abierto")),
      )
      .returning({ id: turnoCaja.id });
    if (cerrados.length === 0)
      throw new ErrorDeNegocio("Otra persona ya cerró esta caja.");
    // No cuadra: se avisa a administración (queda hasta que lo vean).
    if (contado !== r.esperadoCentavos) {
      const [quien] = await tx
        .select({ nombre: usuario.name })
        .from(usuario)
        .where(eq(usuario.id, datos.usuarioId));
      await avisarDescuadre(tx, {
        turnoId: datos.turnoId,
        caja: r.caja,
        cerradoPor: quien?.nombre ?? "Alguien",
        diferenciaCentavos: contado - r.esperadoCentavos,
        nota,
      });
    }
  });
  return resumenDeTurno(db, datos.turnoId);
}

// ── Historial ──────────────────────────────────────────────────────────

export const CIERRES_POR_PAGINA = 30;

/** Turnos, los más recientes primero (abiertos y cerrados). */
export async function listarTurnos(
  db: DbOTx,
  { pagina = 1 }: { pagina?: number } = {},
) {
  const abrio = alias(usuario, "abrio");
  const cerro = alias(usuario, "cerro");
  const filas = await db
    .select({
      id: turnoCaja.id,
      caja: caja.nombre,
      estado: turnoCaja.estado,
      abiertoEn: turnoCaja.abiertoEn,
      cerradoEn: turnoCaja.cerradoEn,
      abiertoPor: abrio.name,
      cerradoPor: cerro.name,
      esperadoCentavos: turnoCaja.esperadoCentavos,
      contadoCentavos: turnoCaja.contadoCentavos,
    })
    .from(turnoCaja)
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .innerJoin(abrio, eq(abrio.id, turnoCaja.abiertoPor))
    .leftJoin(cerro, eq(cerro.id, turnoCaja.cerradoPor))
    .orderBy(desc(turnoCaja.abiertoEn), desc(turnoCaja.id))
    .limit(CIERRES_POR_PAGINA + 1)
    .offset((Math.max(1, pagina) - 1) * CIERRES_POR_PAGINA);
  return {
    turnos: filas.slice(0, CIERRES_POR_PAGINA).map((f) => ({
      ...f,
      diferenciaCentavos:
        f.contadoCentavos !== null && f.esperadoCentavos !== null
          ? f.contadoCentavos - f.esperadoCentavos
          : null,
    })),
    hayMas: filas.length > CIERRES_POR_PAGINA,
  };
}
