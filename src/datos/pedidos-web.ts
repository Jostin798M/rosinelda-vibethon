/**
 * Pedidos enviados desde el sitio (ver el esquema `pedido_web`). El
 * cliente no inicia sesión: el pedido se guarda con su nombre y teléfono,
 * y lo sigue con un enlace de clave al azar. Aquí nunca se cobra ni se
 * toca stock; eso lo hace la caja con `cobrarPedido`.
 */
import { randomBytes } from "node:crypto";
import { and, asc, count, desc, eq, gte } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  type LineaPedidoWeb,
  ordenPreparacion,
  PAGOS_PEDIDO_WEB,
  type PagoPedidoWeb,
  pedidoWeb,
  venta,
} from "@/db/esquema";
import { type Entrega, esEntrega, type LineaWeb } from "@/lib/pedido-web";
import { disponibilidadDeProductos } from "./disponibilidad";
import { ErrorDeNegocio } from "./errores";

/** Del mismo teléfono, cuántos pedidos sin atender en 15 minutos. */
const POR_TELEFONO = 3;
/** En la bandeja, cuántos sin atender como máximo (freno al abuso). */
const EN_BANDEJA = 40;

export type NuevoPedidoWeb = {
  lineas: LineaWeb[];
  entrega: Entrega;
  programadaPara: number | null;
  /** Solo tarjeta o transferencia: el local no recibe efectivo por la web. */
  metodoPago: PagoPedidoWeb;
  nombre: string;
  telefono: string;
  direccion?: string | null;
  referencia?: string | null;
  ubicacion?: string | null;
  nota?: string | null;
  /** Foto del comprobante ya subida (transferencia). */
  comprobanteUrl?: string | null;
  /** Total con IVA que se cobra (lo calcula quien registra el pago). */
  aPagarCentavos?: number | null;
};

const corto = (x: string | null | undefined, max = 200) => {
  const t = (x ?? "").trim().replace(/\s+/g, " ").slice(0, max);
  return t || null;
};

/** Teléfono de Ecuador u otro país: solo dígitos (y un + inicial). */
export function normalizarTelefono(texto: string) {
  const t = texto.trim();
  const digitos = t.replace(/\D/g, "");
  if (digitos.length < 7 || digitos.length > 15) return null;
  return (t.startsWith("+") ? "+" : "") + digitos;
}

/** Solo se acepta un enlace de mapa armado por el propio sitio. */
function ubicacionValida(x: string | null | undefined) {
  return x &&
    /^https:\/\/maps\.google\.com\/\?q=-?\d{1,3}(\.\d+)?,-?\d{1,3}(\.\d+)?$/.test(
      x,
    )
    ? x
    : null;
}

export async function crearPedidoWeb(db: DbOTx, p: NuevoPedidoWeb) {
  const nombre = corto(p.nombre, 80);
  if (!nombre || nombre.length < 2)
    throw new ErrorDeNegocio(
      "Escribe tu nombre para saber a quién entregarlo.",
    );
  const telefono = normalizarTelefono(p.telefono);
  if (!telefono)
    throw new ErrorDeNegocio(
      "Escribe un teléfono válido, así el local puede llamarte.",
    );
  if (!esEntrega(p.entrega)) throw new ErrorDeNegocio("Elige cómo lo recibes.");
  if (!(PAGOS_PEDIDO_WEB as readonly string[]).includes(p.metodoPago))
    throw new ErrorDeNegocio("Elige cómo pagas: tarjeta o transferencia.");
  const direccion = corto(p.direccion);
  if (p.entrega === "domicilio" && !direccion)
    throw new ErrorDeNegocio("Falta la dirección para llevarlo.");
  if (p.lineas.length === 0) throw new ErrorDeNegocio("El pedido está vacío.");

  // Precios y disponibilidad desde la base, nunca desde el navegador.
  const productos = new Map(
    (await disponibilidadDeProductos(db)).map((x) => [x.id, x]),
  );
  const lineas: LineaPedidoWeb[] = [];
  const faltan: string[] = [];
  for (const l of p.lineas) {
    const x = productos.get(l.productoId);
    if (!x) faltan.push("un producto que ya no está en la carta");
    else if (x.estado === "agotado") faltan.push(x.nombre);
    else {
      // Solo se quita lo que está en la receta, y siempre queda algo.
      const quitados = x.receta.filter((r) => l.sin?.includes(r.insumoId));
      if (quitados.length > 0 && quitados.length >= x.receta.length)
        throw new ErrorDeNegocio(
          `«${x.nombre}» necesita al menos uno de sus ingredientes.`,
        );
      lineas.push({
        productoId: x.id,
        nombre: x.nombre,
        cantidad: l.cantidad,
        precioCentavos: x.precioCentavos,
        ...(quitados.length
          ? {
              sin: quitados.map((r) => r.insumoId),
              sinNombres: quitados.map((r) => r.nombre),
            }
          : {}),
      });
    }
  }
  if (faltan.length > 0)
    throw new ErrorDeNegocio(
      `Por ahora no hay ${faltan.join(", ")}. Quítalo del pedido para enviarlo.`,
    );

  const hace15 = new Date(Date.now() - 15 * 60_000);
  const [[mios], [todos]] = await Promise.all([
    db
      .select({ n: count() })
      .from(pedidoWeb)
      .where(
        and(
          eq(pedidoWeb.telefono, telefono),
          eq(pedidoWeb.estado, "recibido"),
          gte(pedidoWeb.creadoEn, hace15),
        ),
      ),
    db
      .select({ n: count() })
      .from(pedidoWeb)
      .where(eq(pedidoWeb.estado, "recibido")),
  ]);
  if (mios.n >= POR_TELEFONO)
    throw new ErrorDeNegocio(
      "Ya tienes pedidos esperando. Espera a que el local los atienda.",
    );
  if (todos.n >= EN_BANDEJA)
    throw new ErrorDeNegocio(
      "El local tiene muchos pedidos en este momento. Intenta en unos minutos o escríbenos por WhatsApp.",
    );

  const clave = randomBytes(12).toString("base64url");
  const [nuevo] = await db
    .insert(pedidoWeb)
    .values({
      clave,
      entrega: p.entrega,
      programadaPara: p.programadaPara ? new Date(p.programadaPara) : null,
      metodoPago: p.metodoPago,
      comprobanteUrl:
        p.metodoPago === "transferencia" ? (p.comprobanteUrl ?? null) : null,
      aPagarCentavos: p.aPagarCentavos ?? null,
      nombre,
      telefono,
      direccion: p.entrega === "domicilio" ? direccion : null,
      referencia: p.entrega === "domicilio" ? corto(p.referencia) : null,
      ubicacion:
        p.entrega === "domicilio" ? ubicacionValida(p.ubicacion) : null,
      nota: corto(p.nota),
      lineas,
      totalCentavos: lineas.reduce(
        (s, l) => s + l.precioCentavos * l.cantidad,
        0,
      ),
    })
    .returning({ id: pedidoWeb.id, clave: pedidoWeb.clave });
  return nuevo;
}

/** Lo que espera en la bandeja de la caja, del más antiguo al más nuevo. */
export async function pedidosWebPendientes(db: DbOTx) {
  return (
    db
      .select({
        id: pedidoWeb.id,
        clave: pedidoWeb.clave,
        entrega: pedidoWeb.entrega,
        programadaPara: pedidoWeb.programadaPara,
        metodoPago: pedidoWeb.metodoPago,
        comprobanteUrl: pedidoWeb.comprobanteUrl,
        aPagarCentavos: pedidoWeb.aPagarCentavos,
        nombre: pedidoWeb.nombre,
        telefono: pedidoWeb.telefono,
        direccion: pedidoWeb.direccion,
        lineas: pedidoWeb.lineas,
        totalCentavos: pedidoWeb.totalCentavos,
        creadoEn: pedidoWeb.creadoEn,
      })
      .from(pedidoWeb)
      // Los pagados con tarjeta ya pasaron a preparación: aquí solo esperan
      // las transferencias, para revisar el comprobante.
      .where(
        and(
          eq(pedidoWeb.estado, "recibido"),
          eq(pedidoWeb.metodoPago, "transferencia"),
        ),
      )
      .orderBy(asc(pedidoWeb.creadoEn))
      .limit(EN_BANDEJA)
  );
}

export type PedidoWebPendiente = Awaited<
  ReturnType<typeof pedidosWebPendientes>
>[number];

/** Un pedido sin atender, para cargarlo en la caja. */
export async function pedidoWebParaCaja(db: DbOTx, clave: string) {
  const [p] = await db
    .select()
    .from(pedidoWeb)
    .where(and(eq(pedidoWeb.clave, clave), eq(pedidoWeb.estado, "recibido")));
  return p ?? null;
}

/** La nota que lleva la orden de preparación: a quién y a dónde. */
export function notaDePedidoWeb(p: {
  nombre: string;
  telefono: string;
  metodoPago: PagoPedidoWeb;
  direccion: string | null;
  referencia: string | null;
  nota: string | null;
}) {
  return [
    `Web: ${p.nombre} · ${p.telefono} · paga con ${p.metodoPago}`,
    p.direccion && `Dirección: ${p.direccion}`,
    p.referencia && `Ref.: ${p.referencia}`,
    p.nota && `Nota: ${p.nota}`,
  ]
    .filter(Boolean)
    .join(" · ")
    .slice(0, 200);
}

export async function rechazarPedidoWeb(
  db: DbOTx,
  id: number,
  motivo: string,
  usuarioId: string,
) {
  const m = corto(motivo, 200);
  if (!m) throw new ErrorDeNegocio("Escribe el motivo, así el cliente lo ve.");
  const hechos = await db
    .update(pedidoWeb)
    .set({
      estado: "rechazado",
      motivoRechazo: m,
      atendidoEn: new Date(),
      atendidoPor: usuarioId,
    })
    .where(and(eq(pedidoWeb.id, id), eq(pedidoWeb.estado, "recibido")))
    .returning({ id: pedidoWeb.id });
  if (hechos.length === 0)
    throw new ErrorDeNegocio("Este pedido ya se atendió.");
}

/**
 * Dentro de la transacción del cobro: el pedido pasa a cobrado con su
 * venta. Si otra caja ya lo cobró o lo rechazó, falla y no se guarda nada.
 */
export async function marcarPedidoWebCobrado(
  tx: DbOTx,
  id: number,
  ventaId: number,
  usuarioId: string,
) {
  const hechos = await tx
    .update(pedidoWeb)
    .set({
      estado: "cobrado",
      ventaId,
      atendidoEn: new Date(),
      atendidoPor: usuarioId,
    })
    .where(and(eq(pedidoWeb.id, id), eq(pedidoWeb.estado, "recibido")))
    .returning({ id: pedidoWeb.id });
  if (hechos.length === 0)
    throw new ErrorDeNegocio("Este pedido de la web ya lo atendió otra caja.");
}

export type PasoSeguimiento =
  | "recibido"
  | "preparando"
  | "listo"
  | "entregado"
  | "rechazado";

/** Lo que ve el cliente en su enlace de seguimiento. */
export async function seguimientoPedidoWeb(db: DbOTx, clave: string) {
  if (!/^[\w-]{16}$/.test(clave)) return null;
  const [p] = await db
    .select({
      estado: pedidoWeb.estado,
      entrega: pedidoWeb.entrega,
      programadaPara: pedidoWeb.programadaPara,
      metodoPago: pedidoWeb.metodoPago,
      aPagarCentavos: pedidoWeb.aPagarCentavos,
      nombre: pedidoWeb.nombre,
      lineas: pedidoWeb.lineas,
      totalCentavos: pedidoWeb.totalCentavos,
      motivoRechazo: pedidoWeb.motivoRechazo,
      creadoEn: pedidoWeb.creadoEn,
      ventaId: pedidoWeb.ventaId,
      cobradoTotal: venta.totalCentavos,
    })
    .from(pedidoWeb)
    .leftJoin(venta, eq(venta.id, pedidoWeb.ventaId))
    .where(eq(pedidoWeb.clave, clave));
  if (!p) return null;
  let paso: PasoSeguimiento =
    p.estado === "rechazado" ? "rechazado" : "recibido";
  let numero: number | null = null;
  if (p.estado === "cobrado" && p.ventaId) {
    const [o] = await db
      .select({
        numero: ordenPreparacion.numero,
        listoEn: ordenPreparacion.listoEn,
        entregadoEn: ordenPreparacion.entregadoEn,
      })
      .from(ordenPreparacion)
      .where(eq(ordenPreparacion.ventaId, p.ventaId))
      .orderBy(desc(ordenPreparacion.id))
      .limit(1);
    numero = o?.numero ?? null;
    paso = o?.entregadoEn ? "entregado" : o?.listoEn ? "listo" : "preparando";
  }
  const { ventaId: _v, ...resto } = p;
  return { ...resto, paso, numero };
}

export type SeguimientoPedidoWeb = NonNullable<
  Awaited<ReturnType<typeof seguimientoPedidoWeb>>
>;
