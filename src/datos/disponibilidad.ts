/**
 * Disponibilidad de productos: cuántas porciones se pueden preparar con
 * lo que hay en bodega. Es lo que caja y meseros necesitan para atender
 * («¿hay copa tropical?»), sin ver la materia prima.
 */
import { and, asc, eq, isNull } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import { categoria, insumo, producto, receta } from "@/db/esquema";

import { POCAS_PORCIONES } from "@/lib/faltantes";

export { POCAS_PORCIONES };

export type EstadoDisponibilidad = "agotado" | "pocas" | "disponible";

type LineaConStock = {
  nombre: string;
  cantidad: number;
  stock: number;
  /** Sin este no se vende. */
  basico?: boolean;
};

export type IngredienteCaja = {
  insumoId: number;
  nombre: string;
  cantidad: number;
  stock: number;
  /** Sin este no se vende. */
  basico: boolean;
};

/**
 * Porciones posibles, con la misma regla que la caja (lib/faltantes):
 * si falta un ingrediente que no es básico, el producto se sigue
 * vendiendo sin él hasta que se reponga. Por eso mandan los básicos: el
 * que alcanza para menos. Si la receta no marca ninguno básico, se puede
 * vender mientras quede al menos uno de sus ingredientes.
 * Devuelve también cuál insumo manda, para explicar por qué se agota.
 */
export function calcularPorciones(lineas: readonly LineaConStock[]) {
  if (lineas.length === 0) return { porciones: 0, limitante: null };
  const basicos = lineas.filter((l) => l.basico);
  const alcanza = (l: LineaConStock) => Math.floor(l.stock / l.cantidad);
  let porciones = basicos.length ? Number.POSITIVE_INFINITY : -1;
  let limitante: string | null = null;
  for (const l of basicos.length ? basicos : lineas) {
    const n = alcanza(l);
    if (basicos.length ? n < porciones : n > porciones) {
      porciones = n;
      limitante = l.nombre;
    }
  }
  return { porciones: Math.max(0, porciones), limitante };
}

export function estadoDe(porciones: number): EstadoDisponibilidad {
  if (porciones <= 0) return "agotado";
  if (porciones <= POCAS_PORCIONES) return "pocas";
  return "disponible";
}

/**
 * Productos con sus porciones disponibles. Dos consultas, sin importar
 * cuántos productos haya. Por defecto solo los activos (lo que se puede
 * vender); administración ve también los inactivos para reactivarlos.
 */
export async function disponibilidadDeProductos(
  db: DbOTx,
  { incluirInactivos = false }: { incluirInactivos?: boolean } = {},
) {
  const [productos, lineas] = await Promise.all([
    db
      .select({
        id: producto.id,
        nombre: producto.nombre,
        precioCentavos: producto.precioCentavos,
        imagenUrl: producto.imagenUrl,
        categoriaId: categoria.id,
        categoria: categoria.nombre,
        categoriaSlug: categoria.slug,
        activo: producto.activo,
      })
      .from(producto)
      .innerJoin(categoria, eq(categoria.id, producto.categoriaId))
      .where(
        and(
          isNull(producto.eliminadoEn),
          incluirInactivos ? undefined : eq(producto.activo, true),
        ),
      )
      .orderBy(asc(categoria.orden), asc(producto.orden), asc(producto.nombre)),
    db
      .select({
        productoId: receta.productoId,
        insumoId: receta.insumoId,
        cantidad: receta.cantidad,
        basico: receta.basico,
        nombre: insumo.nombre,
        stock: insumo.stockActual,
      })
      .from(receta)
      .innerJoin(insumo, eq(insumo.id, receta.insumoId))
      .orderBy(asc(insumo.nombre)),
  ]);

  const porProducto = new Map<number, IngredienteCaja[]>();
  for (const l of lineas) {
    const lista = porProducto.get(l.productoId) ?? [];
    lista.push({
      insumoId: l.insumoId,
      nombre: l.nombre,
      cantidad: l.cantidad,
      stock: l.stock,
      basico: l.basico,
    });
    porProducto.set(l.productoId, lista);
  }

  return productos.map((p) => {
    const receta = porProducto.get(p.id) ?? [];
    const { porciones, limitante } = calcularPorciones(receta);
    return { ...p, porciones, limitante, estado: estadoDe(porciones), receta };
  });
}

/**
 * Ficha de un producto: sus datos, cada insumo de la receta con su stock
 * y para cuántas porciones alcanza, y el total (manda el que alcanza
 * para menos).
 */
export async function detalleDeProducto(db: DbOTx, id: number) {
  const [fila] = await db
    .select({
      id: producto.id,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      precioCentavos: producto.precioCentavos,
      imagenUrl: producto.imagenUrl,
      activo: producto.activo,
      destacado: producto.destacado,
      categoriaId: producto.categoriaId,
      categoria: categoria.nombre,
      categoriaSlug: categoria.slug,
    })
    .from(producto)
    .innerJoin(categoria, eq(categoria.id, producto.categoriaId))
    .where(and(eq(producto.id, id), isNull(producto.eliminadoEn)));
  if (!fila) return null;

  const lineas = await db
    .select({
      insumoId: insumo.id,
      nombre: insumo.nombre,
      unidad: insumo.unidad,
      cantidad: receta.cantidad,
      basico: receta.basico,
      stock: insumo.stockActual,
      stockMinimo: insumo.stockMinimo,
    })
    .from(receta)
    .innerJoin(insumo, eq(insumo.id, receta.insumoId))
    .where(eq(receta.productoId, id))
    .orderBy(asc(insumo.nombre));

  const { porciones, limitante } = calcularPorciones(lineas);
  return {
    ...fila,
    porciones,
    limitante,
    estado: estadoDe(porciones),
    receta: lineas.map((l) => ({
      ...l,
      alcanza: Math.floor(l.stock / l.cantidad),
    })),
  };
}
