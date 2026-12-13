/**
 * Preparación: las órdenes que se ven en la pantalla de quien prepara
 * (lo que en comida rápida se llama KDS). Reemplaza la comanda de papel.
 *
 * Cada venta rápida crea una orden al cobrarse; en una mesa, cada ronda
 * crea la suya al pedirse. Lo que hay que preparar se guarda como copia
 * (nombre, cantidad, indicaciones) para que la pantalla no dependa de que
 * el producto siga existiendo.
 *
 * El estado «a tiempo / casi listo / atrasado» no se guarda: sale del
 * tiempo transcurrido contra `estimadoSeg`. Solo «listo» se marca a mano.
 */
import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { fecha, soloValores } from "./comun";
import { pedidoMesa } from "./mesas";
import { venta } from "./ventas";

export const ORIGENES_ORDEN = ["caja", "mesa"] as const;
/** Cómo se entrega un pedido que llegó por la web. */
export const ENTREGAS_ORDEN = ["retiro", "domicilio"] as const;
export type OrigenOrden = (typeof ORIGENES_ORDEN)[number];

/** Una cosa para preparar. Las partes de un helado armado van juntas. */
export type PlatoOrden = {
  nombre: string;
  cantidad: number;
  /** Partes del helado armado: «Cono», «2 × Helado de mora»… */
  partes?: string[];
  /** Ingredientes que no lleva. */
  sin?: string[];
  nota?: string | null;
};

export const ordenPreparacion = sqliteTable(
  "orden_preparacion",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    /** Día en Ecuador (AAAA-MM-DD): el número vuelve a 1 cada día. */
    dia: text().notNull(),
    numero: integer().notNull(),
    origen: text({ enum: ORIGENES_ORDEN }).notNull(),
    ventaId: integer().references(() => venta.id, { onDelete: "set null" }),
    pedidoMesaId: integer().references(() => pedidoMesa.id, {
      onDelete: "set null",
    }),
    /** Dónde se entrega: «Mesa 4», «Caja 1». */
    destino: text().notNull(),
    platos: text({ mode: "json" }).notNull().$type<PlatoOrden[]>(),
    nota: text(),
    /** Pedido de la web: retiro en el local o a domicilio. */
    entrega: text({ enum: ENTREGAS_ORDEN }),
    /**
     * Para cuándo lo pidió el cliente. La orden espera en «Programadas» y
     * empieza a correr cuando toca prepararla para tenerla a esa hora.
     */
    programadaPara: integer({ mode: "timestamp_ms" }),
    /** Tiempo estimado al crearla, con la cola que había en ese momento. */
    estimadoSeg: integer().notNull(),
    usuarioId: text().references(() => usuario.id, { onDelete: "set null" }),
    creadoEn: fecha().notNull(),
    listoEn: integer({ mode: "timestamp_ms" }),
    listoPor: text().references(() => usuario.id, { onDelete: "set null" }),
    /** Cuando el cliente la retiró o salió a domicilio. */
    entregadoEn: integer({ mode: "timestamp_ms" }),
  },
  (t) => [
    uniqueIndex("orden_dia_numero_unico").on(t.dia, t.numero),
    index("orden_listo_idx").on(t.listoEn, t.creadoEn),
    index("orden_venta_idx").on(t.ventaId),
    soloValores("orden_origen_valido", t.origen, ORIGENES_ORDEN),
    check("orden_estimado_positivo", sql`${t.estimadoSeg} > 0`),
  ],
);
