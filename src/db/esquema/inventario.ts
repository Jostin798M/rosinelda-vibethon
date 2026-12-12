/**
 * Inventario: insumos y su historial de movimientos.
 *
 * El stock se guarda como entero en la unidad más pequeña (gramos,
 * mililitros o unidades), por la misma razón que el dinero va en centavos.
 * La base impide que el stock quede negativo: si una venta intentara
 * descontar de más, la transacción completa falla.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
} from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { fecha, marcasDeTiempo, soloValores } from "./comun";
import { venta } from "./ventas";

export const UNIDADES = ["g", "ml", "unidad"] as const;
export type Unidad = (typeof UNIDADES)[number];

/**
 * Tipo de materia prima, para agrupar el inventario. Las etiquetas para
 * mostrar están en src/lib/cantidades.ts.
 */
export const TIPOS_INSUMO = [
  "helado",
  "fruta",
  "lacteo",
  "topping",
  "cafeteria",
  "cocina",
  "preparado", // se vende tal cual: humitas, paletas…
  "empaque",
  "otro",
] as const;
export type TipoInsumo = (typeof TIPOS_INSUMO)[number];

export const TIPOS_MOVIMIENTO = [
  "ingreso", // llega mercadería
  "venta", // salida automática por una venta
  "anulacion", // devolución por factura anulada
  "ajuste", // corrección manual (merma, conteo físico)
] as const;
export type TipoMovimiento = (typeof TIPOS_MOVIMIENTO)[number];

/**
 * Por qué se ajustó el stock. «conteo» es un conteo físico (la diferencia
 * que no se explica); los demás son mermas: se botó o se regaló algo.
 * Se valida en la aplicación (sin CHECK, para poder agregar motivos sin
 * rehacer la tabla).
 */
export const MOTIVOS_AJUSTE = [
  "conteo",
  "vencido",
  "danado",
  "preparacion",
  "cortesia",
  "personal",
  "otro",
] as const;
export type MotivoAjuste = (typeof MOTIVOS_AJUSTE)[number];

export const insumo = sqliteTable(
  "insumo",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    nombre: text().notNull().unique(),
    unidad: text({ enum: UNIDADES }).notNull(),
    tipo: text({ enum: TIPOS_INSUMO }).notNull().default("otro"),
    stockActual: integer().notNull().default(0),
    stockMinimo: integer().notNull().default(0),
    /**
     * Cuánto cabe en bodega cuando está llena. El stock se muestra contra
     * este valor («600 g de 2 kg»). Puede superarse si llega mucho.
     */
    capacidad: integer(),
    /** Cuántos días tarda el proveedor en traerlo (para saber cuándo pedir). */
    diasEntrega: integer(),
    /** Cuántos días dura desde que llega (propone el vencimiento al ingresar). */
    vidaUtilDias: integer(),
    /** Foto real del insumo, si la hay. */
    imagenUrl: text(),
    activo: integer({ mode: "boolean" }).notNull().default(true),
    /**
     * Eliminado con historial (ventas o movimientos): ya no aparece en
     * ningún lado, pero las facturas y el historial lo siguen nombrando.
     */
    eliminadoEn: integer({ mode: "timestamp_ms" }),
    ...marcasDeTiempo(),
  },
  (t) => [
    check("insumo_stock_no_negativo", sql`${t.stockActual} >= 0`),
    check("insumo_minimo_no_negativo", sql`${t.stockMinimo} >= 0`),
    check(
      "insumo_capacidad_valida",
      sql`${t.capacidad} is null or (${t.capacidad} > 0 and ${t.capacidad} >= ${t.stockMinimo})`,
    ),
    soloValores("insumo_unidad_valida", t.unidad, UNIDADES),
    soloValores("insumo_tipo_valido", t.tipo, TIPOS_INSUMO),
  ],
);

export const movimientoInventario = sqliteTable(
  "movimiento_inventario",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    insumoId: integer()
      .notNull()
      .references(() => insumo.id, { onDelete: "restrict" }),
    tipo: text({ enum: TIPOS_MOVIMIENTO }).notNull(),
    /** Positivo si entra, negativo si sale. */
    cantidad: integer().notNull(),
    /** Stock que quedó después del movimiento: permite auditar el historial. */
    stockResultante: integer().notNull(),
    ventaId: integer().references(() => venta.id, { onDelete: "restrict" }),
    /** Solo en ajustes: conteo físico o el motivo de la merma. */
    motivo: text({ enum: MOTIVOS_AJUSTE }),
    nota: text(),
    usuarioId: text().references(() => usuario.id, { onDelete: "set null" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("movimiento_insumo_fecha_idx").on(t.insumoId, t.creadoEn),
    index("movimiento_venta_idx").on(t.ventaId),
    soloValores("movimiento_tipo_valido", t.tipo, TIPOS_MOVIMIENTO),
    check("movimiento_cantidad_no_cero", sql`${t.cantidad} <> 0`),
    check("movimiento_stock_no_negativo", sql`${t.stockResultante} >= 0`),
  ],
);

/**
 * Lo que llegó en cada ingreso: cuándo entró, cuándo vence, cuánto costó
 * y cuánto queda. Las salidas se descuentan del lote que vence primero
 * (y, a igual vencimiento, del más antiguo). El stock del insumo sigue
 * siendo la verdad; los lotes dicen de qué fecha y a qué costo es.
 */
export const loteInsumo = sqliteTable(
  "lote_insumo",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    insumoId: integer()
      .notNull()
      .references(() => insumo.id, { onDelete: "cascade" }),
    cantidadInicial: integer().notNull(),
    cantidadRestante: integer().notNull(),
    /** Lo que se pagó por todo el lote. null = no se registró. */
    costoCentavos: integer(),
    entradaEn: fecha().notNull(),
    /** null = no vence (o no se registró). */
    expiraEn: integer({ mode: "timestamp_ms" }),
    /** Cuando se botó lo que quedaba (vencido o dañado). */
    bajaEn: integer({ mode: "timestamp_ms" }),
    usuarioId: text().references(() => usuario.id, { onDelete: "set null" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("lote_insumo_restante_idx").on(t.insumoId, t.expiraEn),
    check("lote_inicial_positivo", sql`${t.cantidadInicial} > 0`),
    check("lote_restante_no_negativo", sql`${t.cantidadRestante} >= 0`),
    check(
      "lote_costo_no_negativo",
      sql`${t.costoCentavos} is null or ${t.costoCentavos} >= 0`,
    ),
  ],
);
