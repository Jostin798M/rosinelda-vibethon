/**
 * Catálogo: categorías, productos y la receta de cada producto.
 *
 * Reglas:
 * - Todo producto tiene receta (al menos un insumo), porque cada venta
 *   descuenta del inventario lo que consume.
 * - Los productos no se borran, se desactivan: las ventas pasadas los
 *   siguen nombrando.
 * - El slug (la parte de la URL) se fija al crear y no cambia al
 *   renombrar, para no romper enlaces ya compartidos o indexados.
 */
import { and, asc, eq, isNull, or, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  categoria,
  insumo,
  pedidoMesaItem,
  producto,
  receta,
  ventaDetalle,
} from "@/db/esquema";
import { slugLibre } from "@/lib/texto";
import { contiene } from "./busqueda";
import { ErrorDeNegocio, esValorRepetido } from "./errores";

/*
 * Ojo con las subconsultas: en consultas de una sola tabla Drizzle
 * escribe las columnas sin el nombre de la tabla, y dentro de la
 * subconsulta «id» se confundiría con el de la otra tabla. Por eso se
 * escriben a mano, con alias y la tabla de afuera explícita.
 */

/* ───────────────────────── Categorías ───────────────────────── */

export type DatosCategoria = {
  nombre: string;
  descripcion: string | null;
  orden: number;
  activa: boolean;
};

export async function listarCategorias(db: DbOTx) {
  return db
    .select({
      id: categoria.id,
      nombre: categoria.nombre,
      slug: categoria.slug,
      descripcion: categoria.descripcion,
      orden: categoria.orden,
      activa: categoria.activa,
      productos: sql<number>`(select count(*) from producto p where p.categoria_id = "categoria"."id")`,
    })
    .from(categoria)
    .orderBy(asc(categoria.orden), asc(categoria.nombre));
}

async function slugsDe(db: DbOTx, tabla: typeof categoria | typeof producto) {
  const filas = await db.select({ slug: tabla.slug }).from(tabla);
  return new Set(filas.map((f) => f.slug));
}

export async function crearCategoria(db: DbOTx, datos: DatosCategoria) {
  try {
    const slug = slugLibre(datos.nombre, await slugsDe(db, categoria));
    const [nueva] = await db
      .insert(categoria)
      .values({ ...datos, slug })
      .returning({ id: categoria.id });
    return nueva.id;
  } catch (error) {
    if (esValorRepetido(error))
      throw new ErrorDeNegocio(`Ya existe la categoría «${datos.nombre}».`);
    throw error;
  }
}

export async function editarCategoria(
  db: DbOTx,
  id: number,
  datos: DatosCategoria,
) {
  try {
    const filas = await db
      .update(categoria)
      .set(datos)
      .where(eq(categoria.id, id))
      .returning({ id: categoria.id });
    if (filas.length === 0) throw new ErrorDeNegocio("La categoría no existe.");
  } catch (error) {
    if (esValorRepetido(error))
      throw new ErrorDeNegocio(`Ya existe la categoría «${datos.nombre}».`);
    throw error;
  }
}

/* ───────────────────────── Productos ───────────────────────── */

export type LineaReceta = {
  insumoId: number;
  cantidad: number;
  /** Sin este no se vende (por defecto, no). */
  basico?: boolean;
};

export type DatosProducto = {
  categoriaId: number;
  nombre: string;
  descripcion: string | null;
  precioCentavos: number;
  imagenUrl: string | null;
  activo: boolean;
  destacado: boolean;
};

export async function listarProductos(
  db: DbOTx,
  filtro: {
    categoriaId?: number;
    busqueda?: string;
    soloActivos?: boolean;
  } = {},
) {
  const condiciones = [];
  if (filtro.categoriaId)
    condiciones.push(eq(producto.categoriaId, filtro.categoriaId));
  condiciones.push(isNull(producto.eliminadoEn));
  if (filtro.soloActivos) condiciones.push(eq(producto.activo, true));
  const texto = filtro.busqueda?.trim();
  if (texto) {
    condiciones.push(
      or(
        contiene(producto.nombre, texto),
        contiene(producto.descripcion, texto),
      ),
    );
  }
  return db
    .select({
      id: producto.id,
      nombre: producto.nombre,
      slug: producto.slug,
      descripcion: producto.descripcion,
      precioCentavos: producto.precioCentavos,
      imagenUrl: producto.imagenUrl,
      activo: producto.activo,
      destacado: producto.destacado,
      categoriaId: producto.categoriaId,
      categoria: categoria.nombre,
      insumosEnReceta: sql<number>`(select count(*) from receta r where r.producto_id = "producto"."id")`,
    })
    .from(producto)
    .innerJoin(categoria, eq(categoria.id, producto.categoriaId))
    .where(condiciones.length ? and(...condiciones) : undefined)
    .orderBy(asc(categoria.orden), asc(producto.orden), asc(producto.nombre));
}

export async function obtenerProducto(db: DbOTx, id: number) {
  const fila = await db.query.producto.findFirst({
    where: and(eq(producto.id, id), isNull(producto.eliminadoEn)),
  });
  if (!fila) return null;
  const lineas = await db
    .select({
      insumoId: receta.insumoId,
      cantidad: receta.cantidad,
      basico: receta.basico,
      nombre: insumo.nombre,
      unidad: insumo.unidad,
    })
    .from(receta)
    .innerJoin(insumo, eq(insumo.id, receta.insumoId))
    .where(eq(receta.productoId, id))
    .orderBy(asc(insumo.nombre));
  return { ...fila, receta: lineas };
}

function validarReceta(lineas: LineaReceta[]) {
  if (lineas.length === 0) {
    throw new ErrorDeNegocio(
      "La receta necesita al menos un insumo, para descontarlo del inventario al vender.",
    );
  }
  const vistos = new Set<number>();
  for (const l of lineas) {
    if (!Number.isInteger(l.cantidad) || l.cantidad <= 0) {
      throw new ErrorDeNegocio(
        "Cada insumo de la receta necesita una cantidad entera mayor que cero.",
      );
    }
    if (vistos.has(l.insumoId))
      throw new ErrorDeNegocio("Un insumo aparece dos veces en la receta.");
    vistos.add(l.insumoId);
  }
}

function validarProducto(datos: DatosProducto) {
  if (!datos.nombre.trim())
    throw new ErrorDeNegocio("El producto necesita un nombre.");
  if (!Number.isInteger(datos.precioCentavos) || datos.precioCentavos < 0) {
    throw new ErrorDeNegocio("El precio no puede ser negativo.");
  }
}

/**
 * Crea (id = null) o actualiza un producto junto con su receta, todo en
 * una transacción: nunca queda un producto sin receta a medio guardar.
 */
export async function guardarProducto(
  db: DbOTx,
  id: number | null,
  datos: DatosProducto,
  lineas: LineaReceta[],
) {
  validarProducto(datos);
  validarReceta(lineas);
  return db.transaction(async (tx) => {
    const cat = await tx.query.categoria.findFirst({
      where: eq(categoria.id, datos.categoriaId),
    });
    if (!cat) throw new ErrorDeNegocio("La categoría elegida no existe.");

    let productoId: number;
    if (id === null) {
      const slug = slugLibre(datos.nombre, await slugsDe(tx, producto));
      const [nuevo] = await tx
        .insert(producto)
        .values({ ...datos, slug })
        .returning({ id: producto.id });
      productoId = nuevo.id;
    } else {
      const filas = await tx
        .update(producto)
        .set(datos)
        .where(eq(producto.id, id))
        .returning({ id: producto.id });
      if (filas.length === 0)
        throw new ErrorDeNegocio("El producto no existe.");
      productoId = id;
      await tx.delete(receta).where(eq(receta.productoId, id));
    }

    const ids = lineas.map((l) => l.insumoId);
    const existentes = await tx
      .select({ id: insumo.id })
      .from(insumo)
      .where(sql`${insumo.id} in ${ids}`);
    if (existentes.length !== ids.length)
      throw new ErrorDeNegocio("La receta usa un insumo que no existe.");

    await tx.insert(receta).values(
      lineas.map((l) => ({
        productoId,
        insumoId: l.insumoId,
        cantidad: l.cantidad,
        basico: l.basico ?? false,
      })),
    );
    return productoId;
  });
}

/** Activar o desactivar: un producto inactivo no se vende ni se muestra en el sitio. */
export async function cambiarActivo(db: DbOTx, id: number, activo: boolean) {
  const filas = await db
    .update(producto)
    .set({ activo })
    .where(eq(producto.id, id))
    .returning({ id: producto.id });
  if (filas.length === 0) throw new ErrorDeNegocio("El producto no existe.");
}

/**
 * Elimina un producto. Si nunca se vendió ni está en una cuenta abierta,
 * se borra del todo (con su receta). Si ya se vendió, las facturas lo
 * necesitan: sale de la venta y de todas las listas, su receta se suelta
 * y el historial lo sigue nombrando. Devuelve cómo quedó.
 */
export async function eliminarProducto(
  db: DbOTx,
  id: number,
): Promise<"borrado" | "archivado"> {
  const p = await db.query.producto.findFirst({
    where: and(eq(producto.id, id), isNull(producto.eliminadoEn)),
    columns: { id: true, slug: true },
  });
  if (!p) throw new ErrorDeNegocio("Ese producto no existe.");
  const [enCuenta] = await db
    .select({ n: sql<number>`count(*)` })
    .from(pedidoMesaItem)
    .where(eq(pedidoMesaItem.productoId, id));
  const [vendido] = await db
    .select({ n: sql<number>`count(*)` })
    .from(ventaDetalle)
    .where(eq(ventaDetalle.productoId, id));
  if (Number(enCuenta?.n) === 0 && Number(vendido?.n) === 0) {
    await db.delete(producto).where(eq(producto.id, id));
    return "borrado";
  }
  await db.delete(receta).where(eq(receta.productoId, id));
  await db
    .update(producto)
    .set({
      activo: false,
      destacado: false,
      eliminadoEn: new Date(),
      // Libera la dirección para un producto nuevo con el mismo nombre.
      slug: `${p.slug}--eliminado-${id}`,
    })
    .where(eq(producto.id, id));
  return "archivado";
}

/** Ya se vendió alguna vez (al eliminarlo, el historial se queda). */
export async function productoTieneVentas(db: DbOTx, id: number) {
  const [f] = await db
    .select({ n: sql<number>`count(*)` })
    .from(ventaDetalle)
    .where(eq(ventaDetalle.productoId, id));
  return Number(f?.n) > 0;
}
