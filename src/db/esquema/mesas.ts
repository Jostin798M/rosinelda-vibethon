/**
 * Mesas y sus cuentas abiertas.
 *
 * En una mesa se piden cosas en varias rondas y se cobra al final. Cada
 * ronda queda en `pedido_mesa_item`. Al cobrar se crea la venta normal
 * (con su pago, factura y descuento de stock, en una transacción) y el
 * pedido pasa a «cobrado» con el id de esa venta.
 *
 * El precio no se guarda al pedir: se toma del catálogo al cobrar, igual
 * que en la venta rápida. Así lo que se cobra siempre se calcula en el
 * servidor con la misma función.
 */
import { sql } from "drizzle-orm";
import {
  type AnySQLiteColumn,
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { producto } from "./catalogo";
import { fecha, soloValores } from "./comun";
import { venta } from "./ventas";

export const ESTADOS_PEDIDO_MESA = ["abierto", "cobrado", "cancelado"] as const;
export type EstadoPedidoMesa = (typeof ESTADOS_PEDIDO_MESA)[number];

/**
 * Mesas del local. Administración las crea, renombra y quita.
 *
 * Dividir: una mesa grande (por ejemplo, de 8) se puede partir en mesas
 * más chicas («Mesa 7A» y «Mesa 7B», de 4) para aprovechar el espacio.
 * Las partes tienen `padreId` y la mesa grande queda inactiva mientras
 * está dividida. Al unirlas, las partes quedan inactivas (no se borran,
 * para no perder su historial de cuentas) y la grande vuelve.
 */
export const mesa = sqliteTable(
  "mesa",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nombre: text().notNull().unique(),
    orden: integer().notNull().default(0),
    /** Cuántas personas caben. */
    capacidad: integer().notNull().default(4),
    /** Si es una parte de una mesa dividida, la mesa original. */
    padreId: integer().references((): AnySQLiteColumn => mesa.id, {
      onDelete: "restrict",
    }),
    activa: integer({ mode: "boolean" }).notNull().default(true),
  },
  (t) => [
    check("mesa_capacidad_positiva", sql`${t.capacidad} > 0`),
    index("mesa_padre_idx").on(t.padreId),
  ],
);

export const pedidoMesa = sqliteTable(
  "pedido_mesa",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    mesaId: integer()
      .notNull()
      .references(() => mesa.id, { onDelete: "restrict" }),
    estado: text({ enum: ESTADOS_PEDIDO_MESA }).notNull().default("abierto"),
    abiertoPor: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    ventaId: integer().references(() => venta.id, { onDelete: "restrict" }),
    abiertoEn: fecha().notNull(),
    cerradoEn: integer({ mode: "timestamp_ms" }),
  },
  (t) => [
    // Una mesa solo puede tener una cuenta abierta a la vez.
    uniqueIndex("pedido_mesa_uno_abierto")
      .on(t.mesaId)
      .where(sql`${t.estado} = 'abierto'`),
    index("pedido_mesa_estado_idx").on(t.estado),
    soloValores("pedido_mesa_estado_valido", t.estado, ESTADOS_PEDIDO_MESA),
    check(
      "pedido_mesa_cobrado_tiene_venta",
      sql`${t.estado} <> 'cobrado' or ${t.ventaId} is not null`,
    ),
  ],
);

export const pedidoMesaItem = sqliteTable(
  "pedido_mesa_item",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    pedidoId: integer()
      .notNull()
      .references(() => pedidoMesa.id, { onDelete: "cascade" }),
    productoId: integer()
      .notNull()
      .references(() => producto.id, { onDelete: "restrict" }),
    cantidad: integer().notNull(),
    /** Indicaciones para preparar: «sin crema», «para llevar». */
    nota: text(),
    /**
     * Productos que se piden juntos como uno solo (un helado armado: cono
     * + bolas + salsa). Todos los del mismo helado llevan el mismo valor.
     */
    grupo: text(),
    /** Ingredientes de la receta que el cliente no quiere (ids de insumo). */
    sin: text({ mode: "json" }).$type<number[]>(),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("pedido_mesa_item_pedido_idx").on(t.pedidoId),
    check("pedido_mesa_item_cantidad_positiva", sql`${t.cantidad} > 0`),
  ],
);
