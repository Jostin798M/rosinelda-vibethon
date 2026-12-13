/**
 * Pedidos que un cliente envía desde el sitio, sin pasar por WhatsApp.
 * Llegan a la bandeja de la caja; la caja los carga, los cobra con el
 * flujo normal (venta, pago, factura y stock en una transacción) y el
 * pedido queda unido a su venta. El cliente sigue el estado con un enlace
 * que lleva una clave al azar, sin cuenta.
 *
 * Aquí no se cobra ni se descuenta stock: eso pasa solo al cobrar en caja.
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
import { ENTREGAS_ORDEN } from "./preparacion";
import { venta } from "./ventas";

/**
 * - recibido: esperando en la bandeja de la caja;
 * - cobrado: la caja lo cobró (tiene venta);
 * - rechazado: la caja no puede atenderlo (con motivo).
 */
export const ESTADOS_PEDIDO_WEB = ["recibido", "cobrado", "rechazado"] as const;
/** En los pedidos del sitio no se acepta efectivo: tarjeta o transferencia. */
export const PAGOS_PEDIDO_WEB = ["tarjeta", "transferencia"] as const;
export type PagoPedidoWeb = (typeof PAGOS_PEDIDO_WEB)[number];

export type EstadoPedidoWeb = (typeof ESTADOS_PEDIDO_WEB)[number];

/** Copia de lo pedido, con el precio de la carta en ese momento. */
export type LineaPedidoWeb = {
  productoId: number;
  nombre: string;
  cantidad: number;
  precioCentavos: number;
  /** Ingredientes que no quiere: ids de insumo y sus nombres para mostrar. */
  sin?: number[];
  sinNombres?: string[];
};

export const pedidoWeb = sqliteTable(
  "pedido_web",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    /** Clave al azar del enlace de seguimiento: no se puede adivinar. */
    clave: text().notNull(),
    estado: text({ enum: ESTADOS_PEDIDO_WEB }).notNull().default("recibido"),
    entrega: text({ enum: ENTREGAS_ORDEN }).notNull(),
    /** Para cuándo lo quiere; null es «lo antes posible». */
    programadaPara: integer({ mode: "timestamp_ms" }),
    /** Cómo va a pagar al retirar o al recibir. */
    metodoPago: text({ enum: PAGOS_PEDIDO_WEB }).notNull().default("tarjeta"),
    /** Foto del comprobante que sube el cliente (solo transferencia). */
    comprobanteUrl: text(),
    /** Lo que se paga, con IVA y promociones (lo que debe decir el comprobante). */
    aPagarCentavos: integer(),
    nombre: text().notNull(),
    telefono: text().notNull(),
    direccion: text(),
    referencia: text(),
    /** Enlace del mapa con el punto que marcó el cliente. */
    ubicacion: text(),
    nota: text(),
    lineas: text({ mode: "json" }).notNull().$type<LineaPedidoWeb[]>(),
    /** Total según la carta, antes de IVA. El cobro lo recalcula. */
    totalCentavos: integer().notNull(),
    ventaId: integer().references(() => venta.id, { onDelete: "set null" }),
    motivoRechazo: text(),
    creadoEn: fecha().notNull(),
    atendidoEn: integer({ mode: "timestamp_ms" }),
    atendidoPor: text().references(() => usuario.id, { onDelete: "set null" }),
  },
  (t) => [
    uniqueIndex("pedido_web_clave_unica").on(t.clave),
    uniqueIndex("pedido_web_venta_unica").on(t.ventaId),
    index("pedido_web_estado_idx").on(t.estado, t.creadoEn),
    index("pedido_web_telefono_idx").on(t.telefono, t.creadoEn),
    soloValores("pedido_web_estado_valido", t.estado, ESTADOS_PEDIDO_WEB),
    soloValores("pedido_web_entrega_valida", t.entrega, ENTREGAS_ORDEN),
    soloValores("pedido_web_pago_valido", t.metodoPago, PAGOS_PEDIDO_WEB),
    check("pedido_web_total_positivo", sql`${t.totalCentavos} > 0`),
    check("pedido_web_lineas_json", sql`json_valid(${t.lineas})`),
    // A domicilio hace falta saber a dónde.
    check(
      "pedido_web_direccion",
      sql`${t.entrega} <> 'domicilio' or length(trim(${t.direccion})) > 0`,
    ),
    // Cobrado siempre tiene su venta; rechazado, su motivo.
    check(
      "pedido_web_cobrado_con_venta",
      sql`${t.estado} <> 'cobrado' or ${t.ventaId} is not null`,
    ),
    check(
      "pedido_web_rechazo_con_motivo",
      sql`${t.estado} <> 'rechazado' or length(trim(${t.motivoRechazo})) > 0`,
    ),
  ],
);
