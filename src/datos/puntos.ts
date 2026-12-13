/**
 * Puntos de fidelidad: cada 10 compras, un helado gratis.
 *
 * No hay tabla de puntos. El saldo sale de las ventas completadas del
 * cliente: cada compra suma 1 y cada canje resta 10 (la venta del canje
 * no suma). Así una anulación devuelve lo sumado o lo canjeado sola, y
 * el saldo nunca se descuadra con las facturas.
 */
import { and, eq, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  categoria,
  cliente,
  IDENTIFICACION_CONSUMIDOR_FINAL,
  venta,
} from "@/db/esquema";

export const COMPRAS_PARA_PREMIO = 10;

/** Categorías de la carta que cuentan como «un helado». */
export const CATEGORIAS_PREMIO = ["copas", "sabores"] as const;

export type Puntos = {
  /** Compras que todavía no se canjearon (0 a 10 o más). */
  compras: number;
  /** Cuántos helados gratis puede pedir ahora. */
  premios: number;
  /** Compras que le faltan para el próximo helado gratis. */
  faltan: number;
};

export function saldoDePuntos(comprasHechas: number, canjes: number): Puntos {
  const compras = Math.max(0, comprasHechas - canjes * COMPRAS_PARA_PREMIO);
  const premios = Math.floor(compras / COMPRAS_PARA_PREMIO);
  return {
    compras,
    premios,
    faltan: premios > 0 ? 0 : COMPRAS_PARA_PREMIO - compras,
  };
}

/**
 * Lo que vale el helado gratis en este pedido: la unidad más cara entre
 * las copas y las bolas. Sin ninguna, no hay qué regalar.
 */
export function valorDelPremio(
  lineas: readonly { precioUnitarioCentavos: number; categoriaSlug: string }[],
): number | null {
  const helados = lineas
    .filter((l) =>
      (CATEGORIAS_PREMIO as readonly string[]).includes(l.categoriaSlug),
    )
    .map((l) => l.precioUnitarioCentavos);
  return helados.length ? Math.max(...helados) : null;
}

export async function puntosDeCliente(
  db: DbOTx,
  clienteId: number,
): Promise<Puntos> {
  const [fila] = await db
    .select({
      compras: sql<number>`count(*) filter (where ${venta.canjePuntos} = 0)`,
      canjes: sql<number>`count(*) filter (where ${venta.canjePuntos} = 1)`,
    })
    .from(venta)
    .where(and(eq(venta.clienteId, clienteId), eq(venta.estado, "completada")));
  return saldoDePuntos(fila?.compras ?? 0, fila?.canjes ?? 0);
}

/** Para la caja: al escribir la cédula, cuántas compras lleva. */
export async function puntosPorIdentificacion(
  db: DbOTx,
  identificacion: string,
) {
  const id = identificacion.trim();
  if (!id || id === IDENTIFICACION_CONSUMIDOR_FINAL) return null;
  const c = await db.query.cliente.findFirst({
    where: eq(cliente.identificacion, id),
    columns: { id: true, nombre: true, correo: true, tipoIdentificacion: true },
  });
  if (!c) return null;
  return { ...c, ...(await puntosDeCliente(db, c.id)) };
}

/** Los slugs de categoría de cada producto, para saber cuál es helado. */
export async function slugsDeCategoria(db: DbOTx) {
  const filas = await db
    .select({ id: categoria.id, slug: categoria.slug })
    .from(categoria);
  return new Map(filas.map((f) => [f.id, f.slug]));
}
