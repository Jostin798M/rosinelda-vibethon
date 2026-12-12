/**
 * Avisos para administración (ver el esquema `aviso`). Se crean dentro de
 * la misma transacción que los provoca: si el cierre falla, no queda un
 * aviso suelto.
 */
import { and, count, desc, eq, isNull } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { aviso } from "@/db/esquema";
import { formatearDolares } from "@/lib/dinero";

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
        creadoEn: aviso.creadoEn,
      })
      .from(aviso)
      .where(isNull(aviso.vistoEn))
      .orderBy(desc(aviso.creadoEn), desc(aviso.id))
      .limit(limite),
    db.select({ n: count() }).from(aviso).where(isNull(aviso.vistoEn)),
  ]);
  return { avisos: filas, total: total?.n ?? 0 };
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
