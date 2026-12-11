/**
 * Cuentas por mesa: se abre la cuenta, se agregan rondas y se cobra al
 * final con cobrarPedido (la misma venta atómica que la venta rápida).
 */
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  ajusteLocal,
  mesa,
  pedidoMesa,
  pedidoMesaItem,
  producto,
  usuario,
} from "@/db/esquema";
import { calcularTotales } from "@/lib/dinero";
import { ErrorDeNegocio, esValorRepetido } from "./errores";
import { agruparLineas, cobrarPedido, type PedidoACobrar } from "./ventas";

/** Mesas activas con su cuenta abierta (si hay): lo que ve caja de un vistazo. */
export async function listarMesas(db: DbOTx) {
  const [mesas, abiertas, ajustes] = await Promise.all([
    db
      .select()
      .from(mesa)
      .where(eq(mesa.activa, true))
      .orderBy(asc(mesa.orden), asc(mesa.nombre)),
    db
      .select({
        pedidoId: pedidoMesa.id,
        mesaId: pedidoMesa.mesaId,
        abiertoEn: pedidoMesa.abiertoEn,
        mesero: usuario.name,
        productos: sql<number>`coalesce(sum(${pedidoMesaItem.cantidad}), 0)`,
        subtotal: sql<number>`coalesce(sum(${pedidoMesaItem.cantidad} * ${producto.precioCentavos}), 0)`,
      })
      .from(pedidoMesa)
      .innerJoin(usuario, eq(usuario.id, pedidoMesa.abiertoPor))
      .leftJoin(pedidoMesaItem, eq(pedidoMesaItem.pedidoId, pedidoMesa.id))
      .leftJoin(producto, eq(producto.id, pedidoMesaItem.productoId))
      .where(eq(pedidoMesa.estado, "abierto"))
      .groupBy(pedidoMesa.id),
    db
      .select({ ivaBp: ajusteLocal.ivaBp })
      .from(ajusteLocal)
      .where(eq(ajusteLocal.id, 1)),
  ]);
  const iva = ajustes[0]?.ivaBp ?? 0;
  const porMesa = new Map(abiertas.map((a) => [a.mesaId, a]));
  return mesas.map((m) => {
    const a = porMesa.get(m.id);
    return {
      id: m.id,
      nombre: m.nombre,
      cuenta: a
        ? {
            pedidoId: a.pedidoId,
            abiertoEn: a.abiertoEn,
            mesero: a.mesero,
            productos: Number(a.productos),
            totalCentavos: calcularTotales(
              a.subtotal > 0
                ? [{ precioUnitarioCentavos: Number(a.subtotal), cantidad: 1 }]
                : [],
              iva,
            ).totalCentavos,
          }
        : null,
    };
  });
}

/** Abre la cuenta de una mesa. Si otra persona ya la abrió, devuelve esa. */
export async function abrirCuenta(
  db: DbOTx,
  mesaId: number,
  usuarioId: string,
) {
  const m = await db.query.mesa.findFirst({ where: eq(mesa.id, mesaId) });
  if (!m?.activa) throw new ErrorDeNegocio("La mesa no existe.");
  try {
    const [p] = await db
      .insert(pedidoMesa)
      .values({ mesaId, abiertoPor: usuarioId })
      .returning({ id: pedidoMesa.id });
    return p.id;
  } catch (error) {
    if (!esValorRepetido(error)) throw error;
    const abierta = await cuentaAbierta(db, mesaId);
    if (!abierta) throw error;
    return abierta.id;
  }
}

async function cuentaAbierta(db: DbOTx, mesaId: number) {
  return db.query.pedidoMesa.findFirst({
    where: and(eq(pedidoMesa.mesaId, mesaId), eq(pedidoMesa.estado, "abierto")),
  });
}

async function exigirAbierta(db: DbOTx, pedidoId: number) {
  const p = await db.query.pedidoMesa.findFirst({
    where: eq(pedidoMesa.id, pedidoId),
  });
  if (!p) throw new ErrorDeNegocio("La cuenta no existe.");
  if (p.estado !== "abierto")
    throw new ErrorDeNegocio("Esta cuenta ya se cobró o se cerró.");
  return p;
}

export type LineaRonda = {
  productoId: number;
  cantidad: number;
  nota?: string | null;
};

/** Agrega una ronda a la cuenta. Todos los productos de la ronda llevan la misma hora. */
export async function agregarRonda(
  db: DbOTx,
  pedidoId: number,
  lineas: LineaRonda[],
  usuarioId: string,
) {
  await exigirAbierta(db, pedidoId);
  agruparLineas(lineas); // valida cantidades y que no esté vacía
  const ids = [...new Set(lineas.map((l) => l.productoId))];
  const activos = await db
    .select({
      id: producto.id,
      nombre: producto.nombre,
      activo: producto.activo,
    })
    .from(producto)
    .where(inArray(producto.id, ids));
  for (const id of ids) {
    const p = activos.find((a) => a.id === id);
    if (!p) throw new ErrorDeNegocio("Un producto ya no existe.");
    if (!p.activo)
      throw new ErrorDeNegocio(`«${p.nombre}» ya no está a la venta.`);
  }
  const ahora = new Date();
  await db.insert(pedidoMesaItem).values(
    lineas.map((l) => ({
      pedidoId,
      productoId: l.productoId,
      cantidad: l.cantidad,
      nota: l.nota?.trim() || null,
      usuarioId,
      creadoEn: ahora,
    })),
  );
}

export async function quitarDeCuenta(db: DbOTx, itemId: number) {
  const item = await db.query.pedidoMesaItem.findFirst({
    where: eq(pedidoMesaItem.id, itemId),
  });
  if (!item) return;
  await exigirAbierta(db, item.pedidoId);
  await db.delete(pedidoMesaItem).where(eq(pedidoMesaItem.id, itemId));
}

/** Cierra una cuenta sin cobrar. Solo si está vacía: lo pedido se cobra o se quita antes. */
export async function cerrarCuentaVacia(db: DbOTx, pedidoId: number) {
  await exigirAbierta(db, pedidoId);
  const n = await db.$count(
    pedidoMesaItem,
    eq(pedidoMesaItem.pedidoId, pedidoId),
  );
  if (n > 0)
    throw new ErrorDeNegocio(
      "La cuenta tiene productos: cóbrala o quítalos antes de cerrarla.",
    );
  await db
    .update(pedidoMesa)
    .set({ estado: "cancelado", cerradoEn: new Date() })
    .where(eq(pedidoMesa.id, pedidoId));
}

/** La cuenta abierta de una mesa, con sus rondas y el total actual. */
export async function cuentaDeMesa(db: DbOTx, mesaId: number) {
  const m = await db.query.mesa.findFirst({ where: eq(mesa.id, mesaId) });
  if (!m) return null;
  const abierta = await cuentaAbierta(db, mesaId);
  if (!abierta) return { mesa: m, cuenta: null };
  const [items, ajustes] = await Promise.all([
    db
      .select({
        id: pedidoMesaItem.id,
        productoId: pedidoMesaItem.productoId,
        nombre: producto.nombre,
        imagenUrl: producto.imagenUrl,
        precioUnitarioCentavos: producto.precioCentavos,
        cantidad: pedidoMesaItem.cantidad,
        nota: pedidoMesaItem.nota,
        creadoEn: pedidoMesaItem.creadoEn,
        mesero: usuario.name,
      })
      .from(pedidoMesaItem)
      .innerJoin(producto, eq(producto.id, pedidoMesaItem.productoId))
      .innerJoin(usuario, eq(usuario.id, pedidoMesaItem.usuarioId))
      .where(eq(pedidoMesaItem.pedidoId, abierta.id))
      .orderBy(asc(pedidoMesaItem.creadoEn), asc(pedidoMesaItem.id)),
    db
      .select({ ivaBp: ajusteLocal.ivaBp })
      .from(ajusteLocal)
      .where(eq(ajusteLocal.id, 1)),
  ]);
  // Una ronda = lo que se agregó en el mismo momento.
  const rondas: { hora: Date; mesero: string; items: typeof items }[] = [];
  for (const i of items) {
    const ultima = rondas.at(-1);
    if (ultima && ultima.hora.getTime() === i.creadoEn.getTime())
      ultima.items.push(i);
    else rondas.push({ hora: i.creadoEn, mesero: i.mesero, items: [i] });
  }
  return {
    mesa: m,
    cuenta: {
      id: abierta.id,
      abiertoEn: abierta.abiertoEn,
      rondas,
      totales: calcularTotales(items, ajustes[0]?.ivaBp ?? 0),
    },
  };
}

/** Cobra la cuenta completa de una mesa. */
export async function cobrarMesa(
  db: DbOTx,
  pedidoId: number,
  datos: Omit<PedidoACobrar, "lineas" | "pedidoMesaId">,
) {
  await exigirAbierta(db, pedidoId);
  const items = await db
    .select({
      productoId: pedidoMesaItem.productoId,
      cantidad: pedidoMesaItem.cantidad,
    })
    .from(pedidoMesaItem)
    .where(eq(pedidoMesaItem.pedidoId, pedidoId));
  if (items.length === 0) throw new ErrorDeNegocio("La cuenta está vacía.");
  return cobrarPedido(db, { ...datos, lineas: items, pedidoMesaId: pedidoId });
}
