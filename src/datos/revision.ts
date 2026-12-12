/**
 * Revisión de los cierres que no cuadran. Administración ve el aviso y
 * decide:
 * - visto bueno: si faltó, lo pone el local de sus ganancias; si sobró,
 *   se acepta (queda aparte como sobrante);
 * - sin visto bueno (solo si faltó): todo lo que faltó se descuenta del
 *   sueldo de quien cerró la caja.
 * Al revisarlo, su aviso queda visto.
 */
import { and, desc, eq, gte, isNull, lt, ne, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { aviso, caja, descuentoCaja, turnoCaja, usuario } from "@/db/esquema";
import type { RevisionCierre } from "@/db/esquema/cajas";
import { ErrorDeNegocio } from "./errores";
import type { Rango } from "./resumen";

/** La revisión de un cierre y lo que se descontó a cada quien. */
export async function revisionDeCierre(db: DbOTx, turnoId: number) {
  const [t] = await db
    .select({
      revision: turnoCaja.revision,
      revisadoEn: turnoCaja.revisadoEn,
      revisionNota: turnoCaja.revisionNota,
      revisadoPor: usuario.name,
    })
    .from(turnoCaja)
    .leftJoin(usuario, eq(usuario.id, turnoCaja.revisadoPor))
    .where(eq(turnoCaja.id, turnoId));
  const descuentos = await db
    .select({
      usuarioId: descuentoCaja.usuarioId,
      nombre: usuario.name,
      montoCentavos: descuentoCaja.montoCentavos,
    })
    .from(descuentoCaja)
    .innerJoin(usuario, eq(usuario.id, descuentoCaja.usuarioId))
    .where(eq(descuentoCaja.turnoId, turnoId))
    .orderBy(desc(descuentoCaja.montoCentavos));
  return {
    ...(t ?? {
      revision: null,
      revisadoEn: null,
      revisionNota: null,
      revisadoPor: null,
    }),
    descuentos,
  };
}

/**
 * - visto_bueno: lo que faltó lo pone el local (o se acepta lo que sobró);
 * - descontar: lo que faltó se descuenta entero a quien cerró la caja.
 */
export type DecisionCierre = "visto_bueno" | "descontar";

export async function revisarDescuadre(
  db: DbOTx,
  datos: {
    turnoId: number;
    decision: DecisionCierre;
    nota?: string | null;
    adminId: string;
  },
) {
  return db.transaction(async (tx) => {
    const [t] = await tx
      .select({
        estado: turnoCaja.estado,
        esperado: turnoCaja.esperadoCentavos,
        contado: turnoCaja.contadoCentavos,
        revision: turnoCaja.revision,
        cerradoPor: turnoCaja.cerradoPor,
      })
      .from(turnoCaja)
      .where(eq(turnoCaja.id, datos.turnoId));
    if (!t) throw new ErrorDeNegocio("Ese cierre no existe.");
    if (t.estado !== "cerrado")
      throw new ErrorDeNegocio("La caja sigue abierta: se revisa al cerrarla.");
    const diferencia = (t.contado ?? 0) - (t.esperado ?? 0);
    if (diferencia === 0)
      throw new ErrorDeNegocio("Ese cierre cuadró: no hay nada que revisar.");
    if (t.revision) throw new ErrorDeNegocio("Ese cierre ya se revisó.");
    const descontar = datos.decision === "descontar";
    if (descontar && diferencia > 0)
      throw new ErrorDeNegocio(
        "Lo que sobró no se descuenta a nadie: solo se le da el visto bueno.",
      );
    if (descontar && !t.cerradoPor)
      throw new ErrorDeNegocio("No se sabe quién cerró esta caja.");

    const revisados = await tx
      .update(turnoCaja)
      .set({
        revision: (descontar
          ? "no_aprobado"
          : "aprobado") satisfies RevisionCierre,
        revisadoPor: datos.adminId,
        revisadoEn: new Date(),
        revisionNota: datos.nota?.trim() || null,
      })
      .where(and(eq(turnoCaja.id, datos.turnoId), isNull(turnoCaja.revision)))
      .returning({ id: turnoCaja.id });
    if (revisados.length === 0)
      throw new ErrorDeNegocio("Otra persona ya revisó este cierre.");
    if (descontar && t.cerradoPor)
      await tx.insert(descuentoCaja).values({
        turnoId: datos.turnoId,
        usuarioId: t.cerradoPor,
        montoCentavos: -diferencia,
        decididoPor: datos.adminId,
      });
    await tx
      .update(aviso)
      .set({ vistoEn: new Date(), vistoPor: datos.adminId })
      .where(and(eq(aviso.turnoId, datos.turnoId), isNull(aviso.vistoEn)));
    return {
      diferenciaCentavos: diferencia,
      descontadoCentavos: descontar ? -diferencia : 0,
      localCentavos: !descontar && diferencia < 0 ? -diferencia : 0,
    };
  });
}

/**
 * Diferencias de caja del rango (por fecha de cierre): todo lo que sobró
 * y faltó, cuánto pone el local, cuánto se descuenta a cada persona, el
 * historial de cierres que no cuadraron y cuántos faltan por revisar.
 */
export async function diferenciasDeCaja(db: DbOTx, r: Rango) {
  const enRango = and(
    eq(turnoCaja.estado, "cerrado"),
    gte(turnoCaja.cerradoEn, r.desde),
    lt(turnoCaja.cerradoEn, r.hasta),
    ne(turnoCaja.contadoCentavos, turnoCaja.esperadoCentavos),
  );
  const descontado = db
    .select({
      turnoId: descuentoCaja.turnoId,
      total: sql<number>`sum(${descuentoCaja.montoCentavos})`.as("total"),
    })
    .from(descuentoCaja)
    .groupBy(descuentoCaja.turnoId)
    .as("descontado");
  const [cierres, porPersona] = await Promise.all([
    db
      .select({
        turnoId: turnoCaja.id,
        caja: caja.nombre,
        cerradoEn: turnoCaja.cerradoEn,
        cerradoPor: usuario.name,
        esperado: turnoCaja.esperadoCentavos,
        contado: turnoCaja.contadoCentavos,
        revision: turnoCaja.revision,
        descontado: descontado.total,
      })
      .from(turnoCaja)
      .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
      .leftJoin(usuario, eq(usuario.id, turnoCaja.cerradoPor))
      .leftJoin(descontado, eq(descontado.turnoId, turnoCaja.id))
      .where(enRango)
      .orderBy(desc(turnoCaja.cerradoEn)),
    db
      .select({
        usuarioId: descuentoCaja.usuarioId,
        nombre: usuario.name,
        total: sql<number>`sum(${descuentoCaja.montoCentavos})`,
        cierres: sql<number>`count(distinct ${descuentoCaja.turnoId})`,
      })
      .from(descuentoCaja)
      .innerJoin(turnoCaja, eq(turnoCaja.id, descuentoCaja.turnoId))
      .innerJoin(usuario, eq(usuario.id, descuentoCaja.usuarioId))
      .where(enRango)
      .groupBy(descuentoCaja.usuarioId)
      .orderBy(desc(sql`sum(${descuentoCaja.montoCentavos})`)),
  ]);
  const historial = cierres.map((c) => {
    const diferencia = (c.contado ?? 0) - (c.esperado ?? 0);
    const descontadoCentavos = Number(c.descontado ?? 0);
    return {
      turnoId: c.turnoId,
      caja: c.caja,
      cerradoEn: c.cerradoEn,
      cerradoPor: c.cerradoPor ?? "Sin nombre",
      diferenciaCentavos: diferencia,
      revision: c.revision,
      descontadoCentavos,
      /** Lo que pone el local: lo que faltó en un cierre con visto bueno. */
      localCentavos:
        c.revision === "aprobado" && diferencia < 0 ? -diferencia : 0,
    };
  });
  const suma = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
  return {
    sobranteCentavos: suma(
      historial
        .filter((h) => h.diferenciaCentavos > 0)
        .map((h) => h.diferenciaCentavos),
    ),
    faltanteCentavos: suma(
      historial
        .filter((h) => h.diferenciaCentavos < 0)
        .map((h) => -h.diferenciaCentavos),
    ),
    localCentavos: suma(historial.map((h) => h.localCentavos)),
    /** Lo que faltó en cierres que esperan revisión. */
    porRevisarCentavos: suma(
      historial
        .filter((h) => h.diferenciaCentavos < 0 && h.revision === null)
        .map((h) => -h.diferenciaCentavos),
    ),
    descontadoCentavos: suma(historial.map((h) => h.descontadoCentavos)),
    pendientes: historial.filter((h) => h.revision === null).length,
    historial,
    descuentos: porPersona.map((p) => ({
      usuarioId: p.usuarioId,
      nombre: p.nombre,
      totalCentavos: Number(p.total),
      cierres: Number(p.cierres),
    })),
  };
}

/** Lo que se le descontó a una persona en el rango (su panel). */
export async function descuentosDe(db: DbOTx, usuarioId: string, r: Rango) {
  const filas = await db
    .select({
      turnoId: descuentoCaja.turnoId,
      caja: caja.nombre,
      cerradoEn: turnoCaja.cerradoEn,
      montoCentavos: descuentoCaja.montoCentavos,
    })
    .from(descuentoCaja)
    .innerJoin(turnoCaja, eq(turnoCaja.id, descuentoCaja.turnoId))
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .where(
      and(
        eq(descuentoCaja.usuarioId, usuarioId),
        gte(turnoCaja.cerradoEn, r.desde),
        lt(turnoCaja.cerradoEn, r.hasta),
      ),
    )
    .orderBy(desc(turnoCaja.cerradoEn));
  return {
    totalCentavos: filas.reduce((s, f) => s + f.montoCentavos, 0),
    filas,
  };
}
