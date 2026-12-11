/**
 * Disponibilidad de productos: cuántas porciones se pueden preparar con
 * lo que hay en bodega. Es lo que caja y meseros necesitan para atender
 * («¿hay copa tropical?»), sin ver la materia prima.
 */
import { asc, eq } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { categoria, insumo, producto, receta } from "@/db/esquema";

/** Con esta cantidad o menos, el producto aparece como «quedan pocas». */
export const POCAS_PORCIONES = 5;

export type EstadoDisponibilidad = "agotado" | "pocas" | "disponible";

type LineaConStock = { nombre: string; cantidad: number; stock: number };

/**
 * Porciones posibles: el insumo que alcanza para menos manda.
 * Devuelve también cuál es ese insumo, para explicar por qué se agota.
 */
export function calcularPorciones(lineas: readonly LineaConStock[]) {
  if (lineas.length === 0) return { porciones: 0, limitante: null };
  let porciones = Number.POSITIVE_INFINITY;
  let limitante: string | null = null;
  for (const l of lineas) {
    const alcanza = Math.floor(l.stock / l.cantidad);
    if (alcanza < porciones) {
      porciones = alcanza;
      limitante = l.nombre;
    }
  }
  return { porciones, limitante };
}

export function estadoDe(porciones: number): EstadoDisponibilidad {
  if (porciones <= 0) return "agotado";
  if (porciones <= POCAS_PORCIONES) return "pocas";
  return "disponible";
}

/** Productos activos con sus porciones disponibles. Dos consultas, sin importar cuántos productos haya. */
export async function disponibilidadDeProductos(db: DbOTx) {
  const [productos, lineas] = await Promise.all([
    db
      .select({
        id: producto.id,
        nombre: producto.nombre,
        precioCentavos: producto.precioCentavos,
        imagenUrl: producto.imagenUrl,
        categoriaId: categoria.id,
        categoria: categoria.nombre,
      })
      .from(producto)
      .innerJoin(categoria, eq(categoria.id, producto.categoriaId))
      .where(eq(producto.activo, true))
      .orderBy(asc(categoria.orden), asc(producto.orden), asc(producto.nombre)),
    db
      .select({
        productoId: receta.productoId,
        cantidad: receta.cantidad,
        nombre: insumo.nombre,
        stock: insumo.stockActual,
      })
      .from(receta)
      .innerJoin(insumo, eq(insumo.id, receta.insumoId)),
  ]);

  const porProducto = new Map<number, LineaConStock[]>();
  for (const l of lineas) {
    const lista = porProducto.get(l.productoId) ?? [];
    lista.push(l);
    porProducto.set(l.productoId, lista);
  }

  return productos.map((p) => {
    const { porciones, limitante } = calcularPorciones(
      porProducto.get(p.id) ?? [],
    );
    return { ...p, porciones, limitante, estado: estadoDe(porciones) };
  });
}
