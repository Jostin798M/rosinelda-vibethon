/**
 * Revisión de los cierres que no cuadran. Administración ve el aviso y
 * decide:
 * - visto bueno: lo que faltó se descuenta a quienes atendieron (se
 *   propone repartirlo según lo que cobró cada uno, y se puede cambiar,
 *   hasta $0); lo que sobró queda registrado como sobrante del local;
 * - sin visto bueno: no se descuenta nada; la diferencia queda anotada.
 * Al revisarlo, su aviso queda visto.
 */
import { and, desc, eq, gte, inArray, isNull, lt, ne, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { aviso, caja, descuentoCaja, turnoCaja, usuario } from "@/db/esquema";
import { formatearDolares } from "@/lib/dinero";
import { ErrorDeNegocio } from "./errores";
import type { Rango } from "./resumen";

/**
 * Reparte un monto entre personas en proporción a lo que cobró cada una
 * (si nadie cobró, en partes iguales). Los centavos que sobran del
 * redondeo van a quienes cobraron más, así la suma da exacto.
 */
export function repartir(
  montoCentavos: number,
  personas: readonly { usuarioId: string; totalCentavos: number }[],
) {
  if (personas.length === 0 || montoCentavos <= 0) return [];
  const base = personas.reduce((s, p) => s + p.totalCentavos, 0);
  const pesos = personas.map((p) => (base > 0 ? p.totalCentavos : 1));
  const total = pesos.reduce((s, p) => s + p, 0);
  const partes = personas.map((p, i) => ({
    usuarioId: p.usuarioId,
    exacto: (montoCentavos * pesos[i]) / total,
  }));
  const resultado = partes.map((p) => ({
    usuarioId: p.usuarioId,
    montoCentavos: Math.floor(p.exacto),
  }));
  let resto =
    montoCentavos - resultado.reduce((s, p) => s + p.montoCentavos, 0);
  const orden = partes
    .map((p, i) => ({ i, fraccion: p.exacto - Math.floor(p.exacto) }))
    .sort((a, b) => b.fraccion - a.fraccion || pesos[b.i] - pesos[a.i]);
  for (const { i } of orden) {
    if (resto <= 0) break;
    resultado[i].montoCentavos++;
    resto--;
  }
  return resultado;
}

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

export async function revisarDescuadre(
  db: DbOTx,
  datos: {
    turnoId: number;
    aprobado: boolean;
    /** Solo con visto bueno y si faltó: cuánto a cada persona. */
    descuentos: { usuarioId: string; montoCentavos: number }[];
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
        caja: caja.nombre,
      })
      .from(turnoCaja)
      .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
      .where(eq(turnoCaja.id, datos.turnoId));
    if (!t) throw new ErrorDeNegocio("Ese cierre no existe.");
    if (t.estado !== "cerrado")
      throw new ErrorDeNegocio("La caja sigue abierta: se revisa al cerrarla.");
    const diferencia = (t.contado ?? 0) - (t.esperado ?? 0);
    if (diferencia === 0)
      throw new ErrorDeNegocio("Ese cierre cuadró: no hay nada que revisar.");
    if (t.revision) throw new ErrorDeNegocio("Ese cierre ya se revisó.");

    const descuentos =
      datos.aprobado && diferencia < 0
        ? datos.descuentos.filter((d) => d.montoCentavos !== 0)
        : [];
    for (const d of descuentos)
      if (!Number.isSafeInteger(d.montoCentavos) || d.montoCentavos < 0)
        throw new ErrorDeNegocio("Los montos a descontar deben ser positivos.");
    const suma = descuentos.reduce((s, d) => s + d.montoCentavos, 0);
    if (diferencia < 0 && suma > -diferencia)
      throw new ErrorDeNegocio(
        `No se puede descontar más de lo que faltó (${formatearDolares(-diferencia)}).`,
      );
    if (descuentos.length > 0) {
      const ids = descuentos.map((d) => d.usuarioId);
      const existen = await tx
        .select({ id: usuario.id })
        .from(usuario)
        .where(inArray(usuario.id, ids));
      if (existen.length !== new Set(ids).size)
        throw new ErrorDeNegocio("Alguna de esas personas ya no existe.");
      await tx.insert(descuentoCaja).values(
        descuentos.map((d) => ({
          turnoId: datos.turnoId,
          usuarioId: d.usuarioId,
          montoCentavos: d.montoCentavos,
          decididoPor: datos.adminId,
        })),
      );
    }
    const revisados = await tx
      .update(turnoCaja)
      .set({
        revision: datos.aprobado ? "aprobado" : "no_aprobado",
        revisadoPor: datos.adminId,
        revisadoEn: new Date(),
        revisionNota: datos.nota?.trim() || null,
      })
      .where(and(eq(turnoCaja.id, datos.turnoId), isNull(turnoCaja.revision)))
      .returning({ id: turnoCaja.id });
    if (revisados.length === 0)
      throw new ErrorDeNegocio("Otra persona ya revisó este cierre.");
    await tx
      .update(aviso)
      .set({ vistoEn: new Date(), vistoPor: datos.adminId })
      .where(and(eq(aviso.turnoId, datos.turnoId), isNull(aviso.vistoEn)));
    return { diferenciaCentavos: diferencia, descontadoCentavos: suma };
  });
}

/**
 * Diferencias de caja del rango (por fecha de cierre): sobrantes y
 * faltantes con visto bueno, cuánto se descuenta a cada persona y
 * cuántos cierres faltan por revisar.
 */
export async function diferenciasDeCaja(db: DbOTx, r: Rango) {
  const enRango = and(
    eq(turnoCaja.estado, "cerrado"),
    gte(turnoCaja.cerradoEn, r.desde),
    lt(turnoCaja.cerradoEn, r.hasta),
    ne(turnoCaja.contadoCentavos, turnoCaja.esperadoCentavos),
  );
  const diferencia = sql<number>`(${turnoCaja.contadoCentavos} - ${turnoCaja.esperadoCentavos})`;
  const [[tot], porPersona] = await Promise.all([
    db
      .select({
        sobro: sql<number>`coalesce(sum(case when ${turnoCaja.revision} = 'aprobado' and ${diferencia} > 0 then ${diferencia} end), 0)`,
        falto: sql<number>`coalesce(sum(case when ${turnoCaja.revision} = 'aprobado' and ${diferencia} < 0 then -${diferencia} end), 0)`,
        pendientes: sql<number>`coalesce(sum(case when ${turnoCaja.revision} is null then 1 else 0 end), 0)`,
        sinVisto: sql<number>`coalesce(sum(case when ${turnoCaja.revision} = 'no_aprobado' then 1 else 0 end), 0)`,
      })
      .from(turnoCaja)
      .where(enRango),
    db
      .select({
        usuarioId: descuentoCaja.usuarioId,
        nombre: usuario.name,
        total: sql<number>`sum(${descuentoCaja.montoCentavos})`,
      })
      .from(descuentoCaja)
      .innerJoin(turnoCaja, eq(turnoCaja.id, descuentoCaja.turnoId))
      .innerJoin(usuario, eq(usuario.id, descuentoCaja.usuarioId))
      .where(enRango)
      .groupBy(descuentoCaja.usuarioId)
      .orderBy(desc(sql`sum(${descuentoCaja.montoCentavos})`)),
  ]);
  return {
    sobranteCentavos: Number(tot?.sobro ?? 0),
    faltanteCentavos: Number(tot?.falto ?? 0),
    pendientes: Number(tot?.pendientes ?? 0),
    sinVisto: Number(tot?.sinVisto ?? 0),
    descuentos: porPersona.map((p) => ({
      usuarioId: p.usuarioId,
      nombre: p.nombre,
      totalCentavos: Number(p.total),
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
