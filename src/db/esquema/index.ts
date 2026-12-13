/**
 * Esquema completo de la base. Las relaciones de abajo no crean nada en
 * SQL: solo le dicen a Drizzle cómo unir tablas en las consultas
 * (por ejemplo, una venta con su detalle, su pago y su factura).
 */
import { relations } from "drizzle-orm";
import { cuenta, sesion, usuario } from "./auth";
import { aviso } from "./avisos";
import { caja, movimientoCaja, turnoCaja } from "./cajas";
import { categoria, producto, receta } from "./catalogo";
import { insumo, movimientoInventario } from "./inventario";
import { mesa, pedidoMesa, pedidoMesaItem } from "./mesas";
import { promocion } from "./sitio";
import { cliente, factura, pago, venta, ventaDetalle } from "./ventas";

export * from "./auth";
export * from "./avisos";
export * from "./cajas";
export * from "./cambios";
export * from "./catalogo";
export * from "./inventario";
export * from "./mesas";
export * from "./pedidos-web";
export * from "./preparacion";
export * from "./sitio";
export * from "./ventas";

export const usuarioRelaciones = relations(usuario, ({ many }) => ({
  sesiones: many(sesion),
  cuentas: many(cuenta),
  ventas: many(venta),
}));

export const sesionRelaciones = relations(sesion, ({ one }) => ({
  usuario: one(usuario, { fields: [sesion.userId], references: [usuario.id] }),
}));

export const cuentaRelaciones = relations(cuenta, ({ one }) => ({
  usuario: one(usuario, { fields: [cuenta.userId], references: [usuario.id] }),
}));

export const categoriaRelaciones = relations(categoria, ({ many }) => ({
  productos: many(producto),
}));

export const productoRelaciones = relations(producto, ({ one, many }) => ({
  categoria: one(categoria, {
    fields: [producto.categoriaId],
    references: [categoria.id],
  }),
  receta: many(receta),
}));

export const recetaRelaciones = relations(receta, ({ one }) => ({
  producto: one(producto, {
    fields: [receta.productoId],
    references: [producto.id],
  }),
  insumo: one(insumo, { fields: [receta.insumoId], references: [insumo.id] }),
}));

export const insumoRelaciones = relations(insumo, ({ many }) => ({
  recetas: many(receta),
  movimientos: many(movimientoInventario),
}));

export const movimientoRelaciones = relations(
  movimientoInventario,
  ({ one }) => ({
    insumo: one(insumo, {
      fields: [movimientoInventario.insumoId],
      references: [insumo.id],
    }),
    venta: one(venta, {
      fields: [movimientoInventario.ventaId],
      references: [venta.id],
    }),
    usuario: one(usuario, {
      fields: [movimientoInventario.usuarioId],
      references: [usuario.id],
    }),
  }),
);

export const clienteRelaciones = relations(cliente, ({ many }) => ({
  ventas: many(venta),
}));

export const ventaRelaciones = relations(venta, ({ one, many }) => ({
  usuario: one(usuario, {
    fields: [venta.usuarioId],
    references: [usuario.id],
  }),
  cliente: one(cliente, {
    fields: [venta.clienteId],
    references: [cliente.id],
  }),
  detalle: many(ventaDetalle),
  pagos: many(pago),
  factura: one(factura),
  movimientos: many(movimientoInventario),
  caja: one(caja, {
    fields: [venta.cajaId],
    references: [caja.id],
  }),
  turno: one(turnoCaja, {
    fields: [venta.turnoId],
    references: [turnoCaja.id],
  }),
}));

export const cajaRelaciones = relations(caja, ({ many }) => ({
  turnos: many(turnoCaja),
}));

export const turnoCajaRelaciones = relations(turnoCaja, ({ one, many }) => ({
  caja: one(caja, { fields: [turnoCaja.cajaId], references: [caja.id] }),
  ventas: many(venta),
  movimientos: many(movimientoCaja),
}));

export const movimientoCajaRelaciones = relations(
  movimientoCaja,
  ({ one }) => ({
    turno: one(turnoCaja, {
      fields: [movimientoCaja.turnoId],
      references: [turnoCaja.id],
    }),
  }),
);

export const avisoRelaciones = relations(aviso, ({ one }) => ({
  turno: one(turnoCaja, {
    fields: [aviso.turnoId],
    references: [turnoCaja.id],
  }),
}));

export const ventaDetalleRelaciones = relations(ventaDetalle, ({ one }) => ({
  venta: one(venta, { fields: [ventaDetalle.ventaId], references: [venta.id] }),
  producto: one(producto, {
    fields: [ventaDetalle.productoId],
    references: [producto.id],
  }),
}));

export const pagoRelaciones = relations(pago, ({ one }) => ({
  venta: one(venta, { fields: [pago.ventaId], references: [venta.id] }),
}));

export const facturaRelaciones = relations(factura, ({ one }) => ({
  venta: one(venta, { fields: [factura.ventaId], references: [venta.id] }),
  cliente: one(cliente, {
    fields: [factura.clienteId],
    references: [cliente.id],
  }),
}));

export const promocionRelaciones = relations(promocion, ({ one }) => ({
  producto: one(producto, {
    fields: [promocion.productoId],
    references: [producto.id],
  }),
}));

export const mesaRelaciones = relations(mesa, ({ many }) => ({
  pedidos: many(pedidoMesa),
}));

export const pedidoMesaRelaciones = relations(pedidoMesa, ({ one, many }) => ({
  mesa: one(mesa, { fields: [pedidoMesa.mesaId], references: [mesa.id] }),
  venta: one(venta, { fields: [pedidoMesa.ventaId], references: [venta.id] }),
  items: many(pedidoMesaItem),
}));

export const pedidoMesaItemRelaciones = relations(
  pedidoMesaItem,
  ({ one }) => ({
    pedido: one(pedidoMesa, {
      fields: [pedidoMesaItem.pedidoId],
      references: [pedidoMesa.id],
    }),
    producto: one(producto, {
      fields: [pedidoMesaItem.productoId],
      references: [producto.id],
    }),
  }),
);
