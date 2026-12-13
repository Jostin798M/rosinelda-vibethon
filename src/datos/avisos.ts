/**
 * Avisos para administración (ver el esquema `aviso`). Se crean dentro de
 * la misma transacción que los provoca: si el cierre falla, no queda un
 * aviso suelto.
 */
import { and, count, desc, eq, isNull, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { aviso, insumo, producto, receta } from "@/db/esquema";
import { formatearDolares } from "@/lib/dinero";
import { POCAS_PORCIONES } from "@/lib/faltantes";
import { ErrorDeNegocio } from "./errores";

/** Una caja cerró con dinero de más o de menos. */
export async function avisarDescuadre(
  db: DbOTx,
  datos: {
    turnoId: number;
    caja: string;
    cerradoPor: string;
    diferenciaCentavos: number;
    nota: string | null;
  },
) {
  const monto = formatearDolares(Math.abs(datos.diferenciaCentavos));
  const falta = datos.diferenciaCentavos < 0;
  await db.insert(aviso).values({
    tipo: "descuadre",
    titulo: `${datos.caja} cerró con ${monto} de ${falta ? "menos" : "más"}`,
    detalle: `${datos.nota ? `${datos.cerradoPor} escribió: «${datos.nota}». ` : `Cerró ${datos.cerradoPor}. `}Falta tu visto bueno.`,
    enlace: `/panel/cierres/${datos.turnoId}`,
    diferenciaCentavos: datos.diferenciaCentavos,
    turnoId: datos.turnoId,
  });
}

/**
 * Lo que lleva un producto y está bajo (en el mínimo o sin alcanzar para
 * unas pocas porciones): lo que hay que traer para reponerlo.
 */
async function ingredientesBajos(db: DbOTx, productoId: number) {
  return db
    .select({ id: insumo.id, nombre: insumo.nombre })
    .from(receta)
    .innerJoin(insumo, eq(insumo.id, receta.insumoId))
    .where(
      and(
        eq(receta.productoId, productoId),
        sql`(${insumo.stockActual} <= ${insumo.stockMinimo} or ${insumo.stockActual} < ${receta.cantidad} * ${POCAS_PORCIONES})`,
      ),
    );
}

/**
 * Desde la caja piden que se reponga un producto (agotado o con pocas
 * porciones). Dice qué ingredientes están bajos, para que administración
 * sepa qué traer. Si ya hay un pedido sin ver del mismo producto, no se
 * repite: se suma una vez más y sube arriba en la lista.
 */
export async function pedirReposicion(
  db: DbOTx,
  datos: { productoId: number; quien: string; caja: string | null },
) {
  const [p] = await db
    .select({ nombre: producto.nombre })
    .from(producto)
    .where(eq(producto.id, datos.productoId));
  if (!p) throw new ErrorDeNegocio("Ese producto no existe.");

  const desde = datos.caja ? ` desde ${datos.caja}` : "";

  const [previo] = await db
    .select({ id: aviso.id, veces: aviso.veces })
    .from(aviso)
    .where(
      and(
        eq(aviso.tipo, "reposicion"),
        eq(aviso.productoId, datos.productoId),
        isNull(aviso.vistoEn),
      ),
    );
  if (previo) {
    const veces = previo.veces + 1;
    await db
      .update(aviso)
      .set({
        veces,
        creadoEn: new Date(),
        detalle: `Lo pidieron ${veces} veces; la última, ${datos.quien}${desde}.`,
      })
      .where(eq(aviso.id, previo.id));
    return { veces };
  }
  await db.insert(aviso).values({
    tipo: "reposicion",
    titulo: `Reponer ${p.nombre}`,
    detalle: `Lo pidió ${datos.quien}${desde}.`,
    enlace: `/panel/inventario/producto/${datos.productoId}`,
    productoId: datos.productoId,
  });
  return { veces: 1 };
}

export async function avisosPendientes(db: DbOTx, limite = 20) {
  const [filas, [total]] = await Promise.all([
    db
      .select({
        id: aviso.id,
        tipo: aviso.tipo,
        titulo: aviso.titulo,
        detalle: aviso.detalle,
        enlace: aviso.enlace,
        diferenciaCentavos: aviso.diferenciaCentavos,
        veces: aviso.veces,
        productoId: aviso.productoId,
        creadoEn: aviso.creadoEn,
      })
      .from(aviso)
      .where(isNull(aviso.vistoEn))
      .orderBy(desc(aviso.creadoEn), desc(aviso.id))
      .limit(limite),
    db.select({ n: count() }).from(aviso).where(isNull(aviso.vistoEn)),
  ]);
  // Reposición: qué falta, calculado ahora (ya pudo llegar algo), con
  // enlace a cada ingrediente en bodega.
  const avisos = await Promise.all(
    filas.map(async (f) => ({
      ...f,
      detalle: f.detalle?.replace(/ Falta: .*$/, "") ?? null,
      faltan:
        f.tipo === "reposicion" && f.productoId
          ? await ingredientesBajos(db, f.productoId)
          : [],
    })),
  );
  return { avisos, total: total?.n ?? 0 };
}

export type AvisoPendiente = Awaited<
  ReturnType<typeof avisosPendientes>
>["avisos"][number];

/** Marca un aviso (o todos, sin id) como visto por esta persona. */
export async function marcarAvisosVistos(
  db: DbOTx,
  usuarioId: string,
  id?: number,
) {
  await db
    .update(aviso)
    .set({ vistoEn: new Date(), vistoPor: usuarioId })
    .where(
      id === undefined
        ? isNull(aviso.vistoEn)
        : and(eq(aviso.id, id), isNull(aviso.vistoEn)),
    );
}

/**
 * Alguien quitó algo de una cuenta de mesa. Lo pedido ya fue a
 * preparación, así que administración debe saberlo.
 */
export async function avisarQuitado(
  db: DbOTx,
  datos: { quien: string; que: string; mesa: string },
) {
  await db.insert(aviso).values({
    tipo: "quitado",
    titulo: `${datos.quien} quitó ${datos.que} de ${datos.mesa}`,
    detalle: "Ya se había pedido a preparación.",
    enlace: "/panel/caja/mesas",
  });
}
