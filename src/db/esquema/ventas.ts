/**
 * Ventas, pagos y facturas.
 *
 * Flujo (todo dentro de una transacción al aprobarse el pago):
 *   carrito en el navegador → intento de pago → si se aprueba:
 *   venta + detalle + pago + factura + descuento de stock.
 *
 * Un pago rechazado se guarda con su `pedidoRef` pero no crea venta.
 * Así nunca queda una venta sin pago ni una factura sin venta. Cuando el
 * pedido por fin se aprueba, los intentos rechazados anteriores quedan
 * enlazados a la venta.
 *
 * `pedidoRef` es un identificador que genera el punto de venta para cada
 * pedido. Al ser único en `venta`, un doble clic en «Cobrar» no puede
 * registrar la misma venta dos veces.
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
import { caja, turnoCaja } from "./cajas";
import { producto } from "./catalogo";
import { fecha, soloValores } from "./comun";

export const TIPOS_IDENTIFICACION = [
  "consumidor_final",
  "cedula",
  "ruc",
  "pasaporte",
] as const;

export const METODOS_PAGO = ["efectivo", "tarjeta", "transferencia"] as const;
export type MetodoPago = (typeof METODOS_PAGO)[number];

export const ESTADOS_PAGO = ["aprobado", "rechazado"] as const;
export const ESTADOS_VENTA = ["completada", "anulada"] as const;
export const ESTADOS_FACTURA = ["emitida", "anulada"] as const;
export type EstadoFactura = (typeof ESTADOS_FACTURA)[number];

/** Identificación que el SRI usa para «Consumidor final». */
export const IDENTIFICACION_CONSUMIDOR_FINAL = "9999999999999";

export const cliente = sqliteTable(
  "cliente",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    tipoIdentificacion: text({ enum: TIPOS_IDENTIFICACION }).notNull(),
    identificacion: text().notNull().unique(),
    nombre: text().notNull(),
    correo: text(),
    telefono: text(),
    direccion: text(),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    soloValores(
      "cliente_tipo_valido",
      t.tipoIdentificacion,
      TIPOS_IDENTIFICACION,
    ),
  ],
);

export const venta = sqliteTable(
  "venta",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    pedidoRef: text().notNull().unique(),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    clienteId: integer()
      .notNull()
      .references(() => cliente.id, { onDelete: "restrict" }),
    estado: text({ enum: ESTADOS_VENTA }).notNull().default("completada"),
    subtotalCentavos: integer().notNull(),
    /** Si el descuento fue en porcentaje, se guarda aquí (1000 = 10 %). */
    descuentoPorcentajeBp: integer(),
    descuentoCentavos: integer().notNull().default(0),
    /** Tarifa de IVA vigente al momento de la venta (1500 = 15 %). */
    ivaBp: integer().notNull(),
    ivaCentavos: integer().notNull(),
    totalCentavos: integer().notNull(),
    /** Notas del pedido y de cada producto (sin crema, para llevar…). */
    notas: text(),
    /** Turno de la caja donde se cobró (las ventas antiguas no tienen). */
    turnoId: integer().references(() => turnoCaja.id, {
      onDelete: "restrict",
    }),
    /**
     * Caja donde se cobró, fijada al cobrar: un turno puede mudarse de
     * caja después, pero la factura dice dónde fue.
     */
    cajaId: integer().references(() => caja.id, { onDelete: "restrict" }),
    /**
     * 1 si en esta venta el cliente canjeó su helado gratis (cada 10
     * compras). El saldo de puntos se calcula con las ventas completadas,
     * así que anular devuelve lo sumado y lo canjeado sin tocar nada más.
     */
    canjePuntos: integer().notNull().default(0),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("venta_fecha_idx").on(t.creadoEn),
    index("venta_cliente_idx").on(t.clienteId, t.estado),
    index("venta_turno_idx").on(t.turnoId),
    index("venta_usuario_idx").on(t.usuarioId),
    soloValores("venta_estado_valido", t.estado, ESTADOS_VENTA),
    check(
      "venta_descuento_valido",
      sql`${t.descuentoCentavos} >= 0 and ${t.descuentoCentavos} <= ${t.subtotalCentavos}`,
    ),
    check(
      "venta_total_cuadra",
      sql`${t.totalCentavos} = ${t.subtotalCentavos} - ${t.descuentoCentavos} + ${t.ivaCentavos}`,
    ),
  ],
);

export const ventaDetalle = sqliteTable(
  "venta_detalle",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    ventaId: integer()
      .notNull()
      .references(() => venta.id, { onDelete: "cascade" }),
    productoId: integer()
      .notNull()
      .references(() => producto.id, { onDelete: "restrict" }),
    /** Copia del nombre y precio al vender: si luego cambia el catálogo, la venta no cambia. */
    nombreProducto: text().notNull(),
    precioUnitarioCentavos: integer().notNull(),
    cantidad: integer().notNull(),
    totalCentavos: integer().notNull(),
    /** Si se vendió con promoción: cuál era y el precio sin ella. */
    promocionTitulo: text(),
    precioNormalCentavos: integer(),
  },
  (t) => [
    index("detalle_venta_idx").on(t.ventaId),
    index("detalle_producto_idx").on(t.productoId),
    check("detalle_cantidad_positiva", sql`${t.cantidad} > 0`),
    check(
      "detalle_total_cuadra",
      sql`${t.totalCentavos} = ${t.precioUnitarioCentavos} * ${t.cantidad}`,
    ),
  ],
);

/** Cada intento de pago, aprobado o rechazado. */
export const pago = sqliteTable(
  "pago",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    pedidoRef: text().notNull(),
    ventaId: integer().references(() => venta.id, { onDelete: "restrict" }),
    metodo: text({ enum: METODOS_PAGO }).notNull(),
    estado: text({ enum: ESTADOS_PAGO }).notNull(),
    montoCentavos: integer().notNull(),
    /** Solo efectivo: lo que entregó el cliente y el vuelto. */
    recibidoCentavos: integer(),
    vueltoCentavos: integer(),
    /**
     * Tarjeta: ya no se guarda ningún dato de la tarjeta (se cobra en el
     * datáfono). Estas dos columnas quedan solo por los pagos antiguos.
     */
    tarjetaUltimos4: text(),
    tarjetaMarca: text(),
    /** Tarjeta: código de autorización del datáfono. */
    referencia: text(),
    /** Transferencia: foto del comprobante que mostró el cliente. */
    comprobanteUrl: text(),
    motivoRechazo: text(),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "restrict" }),
    creadoEn: fecha().notNull(),
  },
  (t) => [
    index("pago_pedido_idx").on(t.pedidoRef),
    index("pago_venta_idx").on(t.ventaId),
    // Una venta tiene exactamente un pago aprobado.
    uniqueIndex("pago_un_aprobado_por_venta")
      .on(t.ventaId)
      .where(sql`${t.estado} = 'aprobado'`),
    check(
      "pago_aprobado_tiene_venta",
      sql`${t.estado} <> 'aprobado' or ${t.ventaId} is not null`,
    ),
    soloValores("pago_metodo_valido", t.metodo, METODOS_PAGO),
    soloValores("pago_estado_valido", t.estado, ESTADOS_PAGO),
    check("pago_monto_positivo", sql`${t.montoCentavos} > 0`),
  ],
);

export const factura = sqliteTable(
  "factura",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    /** Secuencial único. Se muestra como 001-001-000000123. */
    numero: integer().notNull().unique(),
    ventaId: integer()
      .notNull()
      .unique()
      .references(() => venta.id, { onDelete: "restrict" }),
    clienteId: integer()
      .notNull()
      .references(() => cliente.id, { onDelete: "restrict" }),
    clienteIdentificacion: text().notNull(),
    clienteNombre: text().notNull(),
    subtotalCentavos: integer().notNull(),
    descuentoCentavos: integer().notNull(),
    ivaBp: integer().notNull(),
    ivaCentavos: integer().notNull(),
    totalCentavos: integer().notNull(),
    formaPago: text({ enum: METODOS_PAGO }).notNull(),
    estado: text({ enum: ESTADOS_FACTURA }).notNull().default("emitida"),
    motivoAnulacion: text(),
    anuladaPor: text().references(() => usuario.id, { onDelete: "restrict" }),
    anuladaEn: integer({ mode: "timestamp_ms" }),
    emitidaEn: fecha().notNull(),
  },
  (t) => [
    index("factura_fecha_idx").on(t.emitidaEn),
    soloValores("factura_estado_valido", t.estado, ESTADOS_FACTURA),
    soloValores("factura_forma_pago_valida", t.formaPago, METODOS_PAGO),
    check(
      "factura_anulada_tiene_motivo",
      sql`${t.estado} <> 'anulada' or (${t.motivoAnulacion} is not null and ${t.anuladaEn} is not null)`,
    ),
  ],
);

/** Contadores (por ahora solo el número de factura). Se incrementan dentro de la transacción. */
export const secuencia = sqliteTable("secuencia", {
  nombre: text().primaryKey(),
  valor: integer().notNull().default(0),
});
