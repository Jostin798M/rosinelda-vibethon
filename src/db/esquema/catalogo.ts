/**
 * Catálogo: categorías, productos y la receta de cada producto.
 *
 * Los precios van en centavos enteros (350 = USD 3,50) para no perder
 * centavos con decimales. La receta dice qué insumos y cuánto de cada uno
 * consume una unidad del producto; con ella se descuenta el stock al vender.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  primaryKey,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { marcasDeTiempo } from "./comun";
import { insumo } from "./inventario";

export const categoria = sqliteTable("categoria", {
  id: integer().primaryKey({ autoIncrement: true }),
  nombre: text().notNull().unique(),
  slug: text().notNull().unique(),
  descripcion: text(),
  orden: integer().notNull().default(0),
  activa: integer({ mode: "boolean" }).notNull().default(true),
  ...marcasDeTiempo(),
});

export const producto = sqliteTable(
  "producto",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    categoriaId: integer()
      .notNull()
      .references(() => categoria.id, { onDelete: "restrict" }),
    nombre: text().notNull(),
    slug: text().notNull().unique(),
    descripcion: text(),
    precioCentavos: integer().notNull(),
    imagenUrl: text(),
    videoUrl: text(),
    activo: integer({ mode: "boolean" }).notNull().default(true),
    destacado: integer({ mode: "boolean" }).notNull().default(false),
    orden: integer().notNull().default(0),
    /**
     * Eliminado con historial (ventas o movimientos): ya no aparece en
     * ningún lado, pero las facturas y el historial lo siguen nombrando.
     */
    eliminadoEn: integer({ mode: "timestamp_ms" }),
    ...marcasDeTiempo(),
  },
  (t) => [
    index("producto_categoria_idx").on(t.categoriaId),
    check("producto_precio_no_negativo", sql`${t.precioCentavos} >= 0`),
  ],
);

export const receta = sqliteTable(
  "receta",
  {
    productoId: integer()
      .notNull()
      .references(() => producto.id, { onDelete: "cascade" }),
    insumoId: integer()
      .notNull()
      .references(() => insumo.id, { onDelete: "restrict" }),
    /** En la unidad del insumo: gramos, mililitros o unidades. */
    cantidad: integer().notNull(),
    /**
     * Sin este ingrediente no se vende (la bola de helado de una copa).
     * Los demás pueden faltar: se vende con aviso (sin barquillos).
     */
    basico: integer({ mode: "boolean" }).notNull().default(false),
  },
  (t) => [
    primaryKey({ columns: [t.productoId, t.insumoId] }),
    index("receta_insumo_idx").on(t.insumoId),
    check("receta_cantidad_positiva", sql`${t.cantidad} > 0`),
  ],
);
