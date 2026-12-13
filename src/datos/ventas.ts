/**
 * Ventas: cobrar un pedido y anular una venta.
 *
 * Cobrar es atómico. Primero se «envía» el pago a la pasarela simulada;
 * si se aprueba, en UNA transacción se crean la venta, su detalle, el
 * pago, la factura con su número y el descuento de stock de cada insumo
 * de la receta. Si algo falla (por ejemplo, se acabó un insumo), no queda
 * nada a medias.
 *
 * Los precios y el IVA se leen de la base dentro de la transacción: lo
 * que manda el navegador son solo productos y cantidades.
 */
import { and, asc, desc, eq, gte, inArray, or, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/sqlite-core";
import type { DbOTx, Tx } from "@/db/conexion";
import {
  ajusteLocal,
  caja,
  cliente,
  type EstadoFactura,
  factura,
  IDENTIFICACION_CONSUMIDOR_FINAL,
  insumo,
  type MetodoPago,
  mesa,
  movimientoInventario,
  pago,
  pedidoMesa,
  producto,
  receta,
  secuencia,
  type TIPOS_IDENTIFICACION,
  turnoCaja,
  usuario,
  venta,
  ventaDetalle,
} from "@/db/esquema";
import {
  calcularTotales,
  calcularVuelto,
  type Descuento,
  ErrorDinero,
  type Totales,
} from "@/lib/dinero";
import { repartirUnidades, textoDeFaltantes } from "@/lib/faltantes";
import {
  esCedulaValida,
  esPasaporteValido,
  esRucValido,
} from "@/lib/identificacion";
import {
  autorizarEnDatafono,
  type ResultadoDatafono,
} from "@/lib/pago-simulado";
import { aplicarPromociones } from "@/lib/promociones";
import { contiene } from "./busqueda";
import { ErrorDeNegocio, esValorRepetido } from "./errores";
import { moverStock } from "./inventario";
import { marcarPedidoWebCobrado } from "./pedidos-web";
import { crearOrden, quitarOrdenDeVenta } from "./preparacion";
import { reglasActivas } from "./promociones";
import {
  COMPRAS_PARA_PREMIO,
  puntosDeCliente,
  puntosPorIdentificacion,
  slugsDeCategoria,
  valorDelPremio,
} from "./puntos";

export type LineaPedido = {
  productoId: number;
  cantidad: number;
  /** Nota para cocina: sin crema, para llevar… */
  nota?: string | null;
  /** Las partes de un helado armado comparten grupo. */
  grupo?: string | null;
  /** Ingredientes de la receta que el cliente no quiere (ids de insumo). */
  sin?: number[] | null;
};

const MAXIMO_NOTAS = 1000;

/**
 * Junta en un solo texto las notas del pedido: las de cada producto, la
 * de cada helado armado (con sus partes) y la general.
 * «Copa Tropical: sin crema · Helado (Cono, Bola de fresa): para llevar».
 */
export function componerNotas(
  lineas: readonly LineaPedido[],
  nombres: ReadonlyMap<number, string>,
  general?: string | null,
  {
    insumos = new Map(),
    faltantes = [],
  }: {
    /** Nombres de los insumos, para escribir «sin crema». */
    insumos?: ReadonlyMap<number, string>;
    /** Lo que no había en bodega y se vendió igual. */
    faltantes?: readonly string[];
  } = {},
) {
  const notas: string[] = [];
  const sinTexto = (l: LineaPedido) =>
    (l.sin ?? [])
      .flatMap((id) => {
        const n = insumos.get(id);
        return n ? [`sin ${n.toLowerCase()}`] : [];
      })
      .join(", ");
  const grupos = new Set<string>();
  for (const l of lineas) {
    if (l.grupo) {
      if (grupos.has(l.grupo)) continue;
      grupos.add(l.grupo);
      const partes = lineas.filter((x) => x.grupo === l.grupo);
      const nota = partes.map((x) => x.nota?.trim()).find(Boolean);
      if (!nota) continue;
      const que = partes.map((x) => {
        const n = nombres.get(x.productoId) ?? "";
        return x.cantidad > 1 ? `${n} ×${x.cantidad}` : n;
      });
      notas.push(`Helado (${que.join(", ")}): ${nota}`);
    } else {
      const texto = [sinTexto(l), l.nota?.trim()].filter(Boolean).join(", ");
      if (texto)
        notas.push(`${nombres.get(l.productoId) ?? "Producto"}: ${texto}`);
    }
  }
  if (faltantes.length)
    notas.push(`No había en bodega: ${faltantes.join(", ")}`);
  if (general?.trim()) notas.push(`Pedido: ${general.trim()}`);
  return notas.length ? notas.join(" · ").slice(0, MAXIMO_NOTAS) : null;
}

export type ClienteFactura =
  | { tipo: "consumidor_final" }
  | {
      tipo: Exclude<(typeof TIPOS_IDENTIFICACION)[number], "consumidor_final">;
      identificacion: string;
      nombre: string;
      correo?: string | null;
      telefono?: string | null;
      direccion?: string | null;
    };

export type PagoPedido =
  | { metodo: "efectivo"; recibidoCentavos: number }
  /** Datáfono simulado: no se recibe ningún dato de la tarjeta. */
  | { metodo: "tarjeta"; resultado: ResultadoDatafono }
  /** Foto del comprobante, ya subida (URL). */
  | { metodo: "transferencia"; comprobanteUrl: string };

export type PedidoACobrar = {
  /** Lo genera el punto de venta; repetirlo no duplica la venta. */
  pedidoRef: string;
  usuarioId: string;
  lineas: LineaPedido[];
  cliente: ClienteFactura;
  pago: PagoPedido;
  descuento?: Descuento | null;
  /** Canjear el helado gratis del cliente (cada 10 compras). */
  canjear?: boolean;
  /** Nota para todo el pedido. */
  nota?: string | null;
  /** Pedido de la web: cómo se entrega y para cuándo (ms). */
  entrega?: "retiro" | "domicilio" | null;
  programadaPara?: number | null;
  /** Pedido enviado desde el sitio: pasa a cobrado en la misma transacción. */
  pedidoWebId?: number;
  /** Si es la cuenta de una mesa, se marca cobrada en la misma transacción. */
  pedidoMesaId?: number;
  /** Turno de la caja donde se cobra (debe estar abierto). */
  turnoId?: number;
  /**
   * Vender aunque falte algún ingrediente (caja ya avisó): se descuenta
   * lo que hay y lo que faltó queda en las notas. Sin esto, falla.
   */
  conFaltantes?: boolean;
};

export type ResultadoCobro =
  | {
      aprobado: true;
      ventaId: number;
      facturaId: number;
      numeroFactura: number;
      totales: Totales;
      vueltoCentavos: number | null;
      /** true si el pedido ya se había cobrado (doble clic, reintento). */
      repetido: boolean;
    }
  | { aprobado: false; motivo: string };

/** Junta líneas repetidas del mismo producto y valida cantidades. */
export function agruparLineas(lineas: readonly LineaPedido[]) {
  if (lineas.length === 0) throw new ErrorDeNegocio("El pedido está vacío.");
  const porProducto = new Map<number, number>();
  for (const l of lineas) {
    if (!Number.isSafeInteger(l.cantidad) || l.cantidad <= 0) {
      throw new ErrorDeNegocio(
        "Cada cantidad debe ser un entero mayor que cero.",
      );
    }
    porProducto.set(
      l.productoId,
      (porProducto.get(l.productoId) ?? 0) + l.cantidad,
    );
  }
  return [...porProducto].map(([productoId, cantidad]) => ({
    productoId,
    cantidad,
  }));
}

export function validarCliente(c: ClienteFactura) {
  if (c.tipo === "consumidor_final") return;
  const id = c.identificacion.trim();
  const valido =
    c.tipo === "cedula"
      ? esCedulaValida(id)
      : c.tipo === "ruc"
        ? esRucValido(id)
        : esPasaporteValido(id);
  if (!valido) {
    const nombre = {
      cedula: "La cédula",
      ruc: "El RUC",
      pasaporte: "El pasaporte",
    }[c.tipo];
    throw new ErrorDeNegocio(`${nombre} no es válido. Revisa los números.`);
  }
  if (!c.nombre.trim())
    throw new ErrorDeNegocio("Escribe el nombre para la factura.");
}

/** Productos del pedido con su precio actual y el IVA vigente. */
/** Lo que costaría el pedido ahora (precios, promociones e IVA de la base). */
export async function cotizarPedido(db: DbOTx, lineas: LineaPedido[]) {
  return (await precios(db, lineas)).totales;
}

async function precios(
  db: DbOTx,
  lineas: LineaPedido[],
  descuento?: Descuento | null,
) {
  const ids = lineas.map((l) => l.productoId);
  const [productos, ajustes, reglas] = await Promise.all([
    db
      .select({
        id: producto.id,
        nombre: producto.nombre,
        precio: producto.precioCentavos,
        categoriaId: producto.categoriaId,
        activo: producto.activo,
      })
      .from(producto)
      .where(inArray(producto.id, ids)),
    db
      .select({ ivaBp: ajusteLocal.ivaBp })
      .from(ajusteLocal)
      .where(eq(ajusteLocal.id, 1)),
    reglasActivas(db),
  ]);
  const ahora = new Date();
  if (!ajustes[0]) throw new ErrorDeNegocio("Faltan los ajustes del local.");
  const porId = new Map(productos.map((p) => [p.id, p]));
  const detalle = lineas.map((l) => {
    const p = porId.get(l.productoId);
    if (!p) throw new ErrorDeNegocio("Un producto del pedido ya no existe.");
    if (!p.activo)
      throw new ErrorDeNegocio(`«${p.nombre}» ya no está a la venta.`);
    // Promoción vigente: se decide aquí, nunca con el precio del navegador.
    const r = aplicarPromociones(
      { id: p.id, categoriaId: p.categoriaId, precioCentavos: p.precio },
      reglas,
      ahora,
    );
    return {
      ...l,
      categoriaId: p.categoriaId,
      nombre: p.nombre,
      precioUnitarioCentavos: r.precioCentavos,
      promocionTitulo: r.promocion?.titulo ?? null,
      precioNormalCentavos: r.promocion ? r.precioNormalCentavos : null,
    };
  });
  try {
    const totales = calcularTotales(detalle, ajustes[0].ivaBp, descuento);
    return { detalle, totales };
  } catch (error) {
    if (error instanceof ErrorDinero) throw new ErrorDeNegocio(error.message);
    throw error;
  }
}

async function ventaExistente(
  db: DbOTx,
  pedidoRef: string,
  totalesSiNo?: Totales,
) {
  const [fila] = await db
    .select({
      ventaId: venta.id,
      facturaId: factura.id,
      numeroFactura: factura.numero,
      subtotalCentavos: venta.subtotalCentavos,
      descuentoCentavos: venta.descuentoCentavos,
      ivaBp: venta.ivaBp,
      ivaCentavos: venta.ivaCentavos,
      totalCentavos: venta.totalCentavos,
      vueltoCentavos: pago.vueltoCentavos,
    })
    .from(venta)
    .innerJoin(factura, eq(factura.ventaId, venta.id))
    // Una venta de $0 (solo el helado gratis) no tiene pago.
    .leftJoin(
      pago,
      and(eq(pago.ventaId, venta.id), eq(pago.estado, "aprobado")),
    )
    .where(eq(venta.pedidoRef, pedidoRef));
  if (!fila) return null;
  const { ventaId, facturaId, numeroFactura, vueltoCentavos, ...t } = fila;
  return {
    aprobado: true as const,
    ventaId,
    facturaId,
    numeroFactura,
    totales: totalesSiNo ?? {
      ...t,
      baseImponibleCentavos: t.subtotalCentavos - t.descuentoCentavos,
    },
    vueltoCentavos,
    repetido: true,
  };
}

async function idCliente(tx: Tx, c: ClienteFactura) {
  if (c.tipo === "consumidor_final") {
    const [cf] = await tx
      .insert(cliente)
      .values({
        tipoIdentificacion: "consumidor_final",
        identificacion: IDENTIFICACION_CONSUMIDOR_FINAL,
        nombre: "Consumidor final",
      })
      .onConflictDoUpdate({
        target: cliente.identificacion,
        set: { nombre: "Consumidor final" },
      })
      .returning({
        id: cliente.id,
        identificacion: cliente.identificacion,
        nombre: cliente.nombre,
      });
    return cf;
  }
  const datos = {
    tipoIdentificacion: c.tipo,
    identificacion: c.identificacion.trim(),
    nombre: c.nombre.trim(),
    correo: c.correo?.trim() || null,
    telefono: c.telefono?.trim() || null,
    direccion: c.direccion?.trim() || null,
  };
  // Si ya existe, se actualizan sus datos con los de esta factura.
  const [fila] = await tx
    .insert(cliente)
    .values(datos)
    .onConflictDoUpdate({ target: cliente.identificacion, set: datos })
    .returning({
      id: cliente.id,
      identificacion: cliente.identificacion,
      nombre: cliente.nombre,
    });
  return fila;
}

/**
 * Qué insumos se descuentan del pedido, según las recetas y sin lo que
 * el cliente no quiso. Si se acepta vender con faltantes, se reparte
 * unidad por unidad lo que hay (ver lib/faltantes): cada unidad lleva
 * la porción completa de un ingrediente o no lo lleva, la bodega nunca
 * queda en negativo y se anota cuántas salieron sin qué. Una unidad sin
 * ninguno de sus ingredientes no se puede vender.
 */
async function consumoDeInsumos(
  tx: Tx,
  lineas: readonly LineaPedido[],
  conFaltantes: boolean,
) {
  const ids = [...new Set(lineas.map((l) => l.productoId))];
  const filas = await tx
    .select({
      productoId: receta.productoId,
      insumoId: receta.insumoId,
      cantidad: receta.cantidad,
      basico: receta.basico,
      nombre: insumo.nombre,
      stock: insumo.stockActual,
      producto: producto.nombre,
    })
    .from(receta)
    .innerJoin(insumo, eq(insumo.id, receta.insumoId))
    .innerJoin(producto, eq(producto.id, receta.productoId))
    .where(inArray(receta.productoId, ids))
    .orderBy(asc(insumo.nombre));
  const nombres = new Map(filas.map((f) => [f.insumoId, f.nombre]));
  const stock = new Map(filas.map((f) => [f.insumoId, f.stock]));
  const consumo = new Map<number, number>();
  const faltantes: string[] = [];

  if (!conFaltantes) {
    // Todo o nada: moverStock falla si algo no alcanza.
    for (const l of lineas) {
      const sin = new Set(l.sin ?? []);
      for (const f of filas)
        if (f.productoId === l.productoId && !sin.has(f.insumoId))
          consumo.set(
            f.insumoId,
            (consumo.get(f.insumoId) ?? 0) + f.cantidad * l.cantidad,
          );
    }
    return { consumo, faltantes, nombres };
  }

  const restante = new Map(stock);
  for (const l of lineas) {
    const sin = new Set(l.sin ?? []);
    const partes = filas.filter(
      (f) => f.productoId === l.productoId && !sin.has(f.insumoId),
    );
    const { grupos, vacias } = repartirUnidades(partes, l.cantidad, restante);
    if (vacias > 0) {
      const nombre = filas.find((f) => f.productoId === l.productoId)?.producto;
      throw new ErrorDeNegocio(
        vacias === l.cantidad
          ? `«${nombre}» está agotado: falta un ingrediente básico.`
          : `Solo alcanza para ${l.cantidad - vacias} de «${nombre}»: a las demás les faltaría un ingrediente básico.`,
      );
    }
    const texto = textoDeFaltantes(grupos);
    if (texto)
      faltantes.push(`${partes[0]?.producto ?? "Producto"} (${texto})`);
  }
  for (const [id, hay] of stock) {
    const usa = hay - (restante.get(id) ?? hay);
    if (usa > 0) consumo.set(id, usa);
  }
  return { consumo, faltantes, nombres };
}

/**
 * El descuento del helado gratis: la copa o bola más cara del pedido.
 * Se calcula en el servidor y solo si el cliente tiene el premio.
 */
async function descuentoPorCanje(
  db: DbOTx,
  lineas: LineaPedido[],
  c: ClienteFactura,
  otro?: Descuento | null,
): Promise<Descuento> {
  if (otro)
    throw new ErrorDeNegocio(
      "El helado gratis no se combina con otro descuento.",
    );
  if (c.tipo === "consumidor_final")
    throw new ErrorDeNegocio(
      "El helado gratis se canjea con la cédula del cliente.",
    );
  const puntos = await puntosPorIdentificacion(db, c.identificacion);
  if (!puntos?.premios)
    throw new ErrorDeNegocio(
      `Este cliente aún no tiene su helado gratis: lleva ${puntos?.compras ?? 0} de ${COMPRAS_PARA_PREMIO} compras.`,
    );
  const [{ detalle }, slugs] = await Promise.all([
    precios(db, lineas, null),
    slugsDeCategoria(db),
  ]);
  const valor = valorDelPremio(
    detalle.map((d) => ({
      precioUnitarioCentavos: d.precioUnitarioCentavos,
      categoriaSlug: slugs.get(d.categoriaId) ?? "",
    })),
  );
  if (valor === null)
    throw new ErrorDeNegocio(
      "Agrega una copa o una bola de helado para canjear el premio.",
    );
  return { tipo: "monto", centavos: valor };
}

/**
 * Para el diálogo de cobro: cuánto vale el helado gratis en este pedido y
 * cómo queda el total. Si no se puede canjear, el porqué.
 */
export async function vistaDelCanje(
  db: DbOTx,
  lineasPedido: LineaPedido[],
  identificacion: string,
): Promise<
  { premioCentavos: number; totalCentavos: number } | { error: string }
> {
  const lineas = agruparLineas(lineasPedido);
  try {
    const descuento = await descuentoPorCanje(db, lineas, {
      tipo: "cedula",
      identificacion,
      nombre: "",
    });
    const { totales } = await precios(db, lineas, descuento);
    return {
      premioCentavos: totales.descuentoCentavos,
      totalCentavos: totales.totalCentavos,
    };
  } catch (error) {
    if (error instanceof ErrorDeNegocio) return { error: error.message };
    throw error;
  }
}

export async function cobrarPedido(
  db: DbOTx,
  pedido: PedidoACobrar,
): Promise<ResultadoCobro> {
  const lineas = agruparLineas(pedido.lineas);
  validarCliente(pedido.cliente);

  const previa = await ventaExistente(db, pedido.pedidoRef);
  if (previa) return previa;

  // 1. Pasarela: se decide con el total calculado aquí, nunca el del navegador.
  const descuento = pedido.canjear
    ? await descuentoPorCanje(db, lineas, pedido.cliente, pedido.descuento)
    : pedido.descuento;
  const { totales } = await precios(db, lineas, descuento);
  const p = pedido.pago;
  let datosPago: Partial<typeof pago.$inferInsert> = {};
  // Solo el helado gratis: no hay nada que cobrar ni pago que registrar.
  const gratis = totales.totalCentavos === 0;
  // Lo que llega por la web se paga con tarjeta o transferencia.
  if (pedido.pedidoWebId !== undefined && !gratis && p.metodo === "efectivo")
    throw new ErrorDeNegocio(
      "Los pedidos de la web se pagan con tarjeta o transferencia.",
    );
  if (gratis) {
    datosPago = {};
  } else if (p.metodo === "efectivo") {
    try {
      const vuelto = calcularVuelto(totales.totalCentavos, p.recibidoCentavos);
      datosPago = {
        recibidoCentavos: p.recibidoCentavos,
        vueltoCentavos: vuelto,
      };
    } catch (error) {
      if (error instanceof ErrorDinero) throw new ErrorDeNegocio(error.message);
      throw error;
    }
  } else if (p.metodo === "tarjeta") {
    const autorizacion = autorizarEnDatafono(p.resultado);
    if (!autorizacion.aprobada) {
      await db.insert(pago).values({
        pedidoRef: pedido.pedidoRef,
        metodo: "tarjeta",
        estado: "rechazado",
        montoCentavos: totales.totalCentavos,
        motivoRechazo: autorizacion.motivo,
        usuarioId: pedido.usuarioId,
      });
      return { aprobado: false, motivo: autorizacion.motivo };
    }
    datosPago = { referencia: autorizacion.codigo };
  } else {
    if (!/^https:\/\/\S+$/.test(p.comprobanteUrl)) {
      throw new ErrorDeNegocio(
        "Sube la foto del comprobante de la transferencia.",
      );
    }
    datosPago = { comprobanteUrl: p.comprobanteUrl };
  }

  // 2. Todo lo demás, en una sola transacción.
  try {
    return await db.transaction(async (tx) => {
      // El premio se vuelve a comprobar aquí: nadie lo canjea dos veces.
      const descuentoTx = pedido.canjear
        ? await descuentoPorCanje(tx, lineas, pedido.cliente, pedido.descuento)
        : pedido.descuento;
      const { detalle, totales: t } = await precios(tx, lineas, descuentoTx);
      if (t.totalCentavos !== totales.totalCentavos) {
        throw new ErrorDeNegocio(
          "Los precios cambiaron mientras cobrabas. Revisa el total y vuelve a cobrar.",
        );
      }
      let cajaId: number | null = null;
      if (pedido.turnoId !== undefined) {
        const [t] = await tx
          .select({ estado: turnoCaja.estado, cajaId: turnoCaja.cajaId })
          .from(turnoCaja)
          .where(eq(turnoCaja.id, pedido.turnoId));
        if (t?.estado !== "abierto")
          throw new ErrorDeNegocio(
            "Esta caja se cerró. Ábrela de nuevo para cobrar.",
          );
        cajaId = t.cajaId;
      }
      const c = await idCliente(tx, pedido.cliente);
      const { consumo, faltantes, nombres } = await consumoDeInsumos(
        tx,
        pedido.lineas,
        pedido.conFaltantes ?? false,
      );

      const [v] = await tx
        .insert(venta)
        .values({
          pedidoRef: pedido.pedidoRef,
          usuarioId: pedido.usuarioId,
          clienteId: c.id,
          turnoId: pedido.turnoId ?? null,
          cajaId,
          subtotalCentavos: t.subtotalCentavos,
          descuentoPorcentajeBp:
            descuentoTx?.tipo === "porcentaje" ? descuentoTx.bp : null,
          descuentoCentavos: t.descuentoCentavos,
          canjePuntos: pedido.canjear ? 1 : 0,
          ivaBp: t.ivaBp,
          ivaCentavos: t.ivaCentavos,
          totalCentavos: t.totalCentavos,
          notas: componerNotas(
            pedido.lineas,
            new Map(detalle.map((d) => [d.productoId, d.nombre])),
            pedido.nota,
            { insumos: nombres, faltantes },
          ),
        })
        .returning({ id: venta.id });

      await tx.insert(ventaDetalle).values(
        detalle.map((d) => ({
          ventaId: v.id,
          productoId: d.productoId,
          nombreProducto: d.nombre,
          precioUnitarioCentavos: d.precioUnitarioCentavos,
          cantidad: d.cantidad,
          totalCentavos: d.precioUnitarioCentavos * d.cantidad,
          promocionTitulo: d.promocionTitulo,
          precioNormalCentavos: d.precioNormalCentavos,
        })),
      );

      if (!gratis)
        await tx.insert(pago).values({
          pedidoRef: pedido.pedidoRef,
          ventaId: v.id,
          metodo: p.metodo,
          estado: "aprobado",
          montoCentavos: t.totalCentavos,
          usuarioId: pedido.usuarioId,
          ...datosPago,
        });
      // Los intentos rechazados del mismo pedido quedan enlazados a la venta.
      await tx
        .update(pago)
        .set({ ventaId: v.id })
        .where(
          and(
            eq(pago.pedidoRef, pedido.pedidoRef),
            eq(pago.estado, "rechazado"),
          ),
        );

      const [s] = await tx
        .update(secuencia)
        .set({ valor: sql`${secuencia.valor} + 1` })
        .where(eq(secuencia.nombre, "factura"))
        .returning({ valor: secuencia.valor });
      if (!s)
        throw new ErrorDeNegocio(
          "Falta el contador de facturas. Ejecuta la semilla.",
        );

      const [f] = await tx
        .insert(factura)
        .values({
          numero: s.valor,
          ventaId: v.id,
          clienteId: c.id,
          clienteIdentificacion: c.identificacion,
          clienteNombre: c.nombre,
          subtotalCentavos: t.subtotalCentavos,
          descuentoCentavos: t.descuentoCentavos,
          ivaBp: t.ivaBp,
          ivaCentavos: t.ivaCentavos,
          totalCentavos: t.totalCentavos,
          formaPago: p.metodo,
        })
        .returning({ id: factura.id });

      for (const [insumoId, cantidad] of consumo) {
        await moverStock(tx, {
          insumoId,
          tipo: "venta",
          cantidad: -cantidad,
          usuarioId: pedido.usuarioId,
          ventaId: v.id,
          nota: `Factura ${s.valor}`,
        });
      }

      // Venta rápida: la orden va a la pantalla de preparación al cobrar.
      // En una mesa ya se mandó cada ronda al pedirla.
      if (pedido.pedidoMesaId === undefined) {
        const [cj] = cajaId
          ? await tx
              .select({ nombre: caja.nombre })
              .from(caja)
              .where(eq(caja.id, cajaId))
          : [];
        await crearOrden(tx, {
          lineas: pedido.lineas,
          origen: "caja",
          destino: cj?.nombre ?? "Caja",
          ventaId: v.id,
          nota: pedido.nota,
          usuarioId: pedido.usuarioId,
          entrega: pedido.entrega ?? null,
          programadaPara: pedido.programadaPara ?? null,
        });
      }

      if (pedido.pedidoWebId !== undefined)
        await marcarPedidoWebCobrado(
          tx,
          pedido.pedidoWebId,
          v.id,
          pedido.usuarioId,
        );

      if (pedido.pedidoMesaId !== undefined) {
        const cerradas = await tx
          .update(pedidoMesa)
          .set({ estado: "cobrado", ventaId: v.id, cerradoEn: new Date() })
          .where(
            and(
              eq(pedidoMesa.id, pedido.pedidoMesaId),
              eq(pedidoMesa.estado, "abierto"),
            ),
          )
          .returning({ id: pedidoMesa.id });
        if (cerradas.length === 0)
          throw new ErrorDeNegocio("Esta cuenta ya se cobró o se canceló.");
      }

      return {
        aprobado: true as const,
        ventaId: v.id,
        facturaId: f.id,
        numeroFactura: s.valor,
        totales: t,
        vueltoCentavos: datosPago.vueltoCentavos ?? null,
        repetido: false,
      };
    });
  } catch (error) {
    // Doble clic: la otra petición ya creó la venta con este pedidoRef.
    if (esValorRepetido(error)) {
      const ya = await ventaExistente(db, pedido.pedidoRef);
      if (ya) return ya;
    }
    throw error;
  }
}

/**
 * Anula una venta: la factura queda anulada con su motivo y cada insumo
 * vuelve a la bodega. Todo en una transacción.
 */
export async function anularVenta(
  db: DbOTx,
  ventaId: number,
  motivo: string,
  usuarioId: string,
) {
  const texto = motivo.trim();
  if (texto.length < 5)
    throw new ErrorDeNegocio("Escribe el motivo de la anulación.");
  await db.transaction(async (tx) => {
    const filas = await tx
      .update(venta)
      .set({ estado: "anulada" })
      .where(and(eq(venta.id, ventaId), eq(venta.estado, "completada")))
      .returning({ id: venta.id });
    if (filas.length === 0) {
      const existe = await tx.query.venta.findFirst({
        where: eq(venta.id, ventaId),
      });
      throw new ErrorDeNegocio(
        existe ? "Esta venta ya estaba anulada." : "La venta no existe.",
      );
    }
    await quitarOrdenDeVenta(tx, ventaId);
    const [f] = await tx
      .update(factura)
      .set({
        estado: "anulada",
        motivoAnulacion: texto,
        anuladaPor: usuarioId,
        anuladaEn: new Date(),
      })
      .where(eq(factura.ventaId, ventaId))
      .returning({ numero: factura.numero });

    const salidas = await tx
      .select({
        insumoId: movimientoInventario.insumoId,
        total: sql<number>`sum(${movimientoInventario.cantidad})`,
      })
      .from(movimientoInventario)
      .where(
        and(
          eq(movimientoInventario.ventaId, ventaId),
          eq(movimientoInventario.tipo, "venta"),
        ),
      )
      .groupBy(movimientoInventario.insumoId);
    for (const s of salidas) {
      if (s.total >= 0) continue;
      await moverStock(tx, {
        insumoId: s.insumoId,
        tipo: "anulacion",
        cantidad: -s.total,
        usuarioId,
        ventaId,
        nota: `Anulación de la factura ${f?.numero ?? ""}`.trim(),
      });
    }
  });
}

/** «001-001-000000123», como se imprime en la factura. */
export function numeroDeFactura(
  establecimiento: string,
  puntoEmision: string,
  numero: number,
) {
  return `${establecimiento}-${puntoEmision}-${String(numero).padStart(9, "0")}`;
}

/** Todo lo que se imprime en una factura: local, cliente, detalle y pago. */
export async function facturaCompleta(db: DbOTx, facturaId: number) {
  const f = await db.query.factura.findFirst({
    where: eq(factura.id, facturaId),
    with: {
      venta: {
        with: {
          detalle: true,
          pagos: { where: eq(pago.estado, "aprobado") },
          usuario: { columns: { name: true } },
          caja: { columns: { nombre: true } },
          cliente: true,
        },
      },
    },
  });
  if (!f) return null;
  const local = await db.query.ajusteLocal.findFirst({
    where: eq(ajusteLocal.id, 1),
  });
  if (!local) throw new ErrorDeNegocio("Faltan los ajustes del local.");
  const mesaCobrada = await db
    .select({ nombre: mesa.nombre })
    .from(pedidoMesa)
    .innerJoin(mesa, eq(mesa.id, pedidoMesa.mesaId))
    .where(eq(pedidoMesa.ventaId, f.ventaId));
  return {
    ...f,
    numeroCompleto: numeroDeFactura(
      local.establecimiento,
      local.puntoEmision,
      f.numero,
    ),
    local,
    mesa: mesaCobrada[0]?.nombre ?? null,
    pago: f.venta.pagos[0] ?? null,
    // La tarjeta de sellos de hoy (consumidor final no acumula).
    puntos:
      f.clienteIdentificacion === IDENTIFICACION_CONSUMIDOR_FINAL
        ? null
        : await puntosDeCliente(db, f.venta.clienteId),
  };
}

export const PERIODOS = ["hoy", "semana", "mes", "todas"] as const;
export type Periodo = (typeof PERIODOS)[number];

const DIA = 86_400_000;
/** Ecuador continental: UTC−5 todo el año (sin horario de verano). */
const DESFASE_ECUADOR = 5 * 3_600_000;

/** Desde cuándo cuenta cada periodo, en hora de Ecuador. */
export function inicioDePeriodo(periodo: Periodo, ahora = Date.now()) {
  if (periodo === "todas") return null;
  const hoy =
    Math.floor((ahora - DESFASE_ECUADOR) / DIA) * DIA + DESFASE_ECUADOR;
  if (periodo === "hoy") return new Date(hoy);
  if (periodo === "semana") return new Date(hoy - 6 * DIA);
  return new Date(hoy - 29 * DIA);
}

export const FACTURAS_POR_PAGINA = 30;

/** Filtros de la lista de facturas (y de lo que se exporta). */
export type FiltrosFacturas = {
  texto?: string;
  periodo?: Periodo;
  /** Solo las pagadas así. */
  formaPago?: MetodoPago;
  /** «emitida» = vigentes; «anulada» = solo anuladas. */
  estado?: EstadoFactura;
  /** Solo las de este turno de caja (lo que ve el cajero). */
  turnoId?: number;
  ahora?: number;
};

function condicionesDeFacturas({
  texto = "",
  periodo = "hoy",
  formaPago,
  estado,
  turnoId,
  ahora = Date.now(),
}: FiltrosFacturas) {
  const desde = turnoId ? null : inicioDePeriodo(periodo, ahora);
  const delTurno = turnoId ? eq(venta.turnoId, turnoId) : undefined;
  const enPeriodo = desde ? gte(factura.emitidaEn, desde) : undefined;
  const t = texto.trim();
  const digitos = t.replace(/\D/g, "");
  // «001-001-000000037» o «37» buscan la factura 37.
  const numero =
    /^[\d\s-]+$/.test(t) && digitos ? Number(digitos.slice(-9)) : null;
  const busqueda = t
    ? or(
        contiene(factura.clienteNombre, t),
        contiene(factura.clienteIdentificacion, t),
        numero !== null ? eq(factura.numero, numero) : undefined,
      )
    : undefined;
  const pago = formaPago ? eq(factura.formaPago, formaPago) : undefined;
  return {
    todas: and(
      enPeriodo,
      delTurno,
      busqueda,
      pago,
      estado ? eq(factura.estado, estado) : undefined,
    ),
    // El resumen cuenta lo vendido: vigentes del periodo y forma de pago,
    // sin importar la búsqueda.
    resumen: and(enPeriodo, delTurno, pago, eq(factura.estado, "emitida")),
  };
}

async function numeracion(db: DbOTx) {
  const local = await db.query.ajusteLocal.findFirst({
    where: eq(ajusteLocal.id, 1),
    columns: { establecimiento: true, puntoEmision: true },
  });
  return (n: number) =>
    numeroDeFactura(
      local?.establecimiento ?? "001",
      local?.puntoEmision ?? "001",
      n,
    );
}

/**
 * Facturas, de la más nueva a la más antigua. Busca por número, nombre o
 * identificación del cliente, y filtra por periodo, forma de pago y
 * estado. Cada una dice quién la cobró y en qué caja.
 */
export async function listarFacturas(
  db: DbOTx,
  { pagina = 1, ...filtros }: FiltrosFacturas & { pagina?: number },
) {
  const donde = condicionesDeFacturas(filtros);
  const filas = await db
    .select({
      id: factura.id,
      numero: factura.numero,
      emitidaEn: factura.emitidaEn,
      clienteNombre: factura.clienteNombre,
      clienteIdentificacion: factura.clienteIdentificacion,
      totalCentavos: factura.totalCentavos,
      formaPago: factura.formaPago,
      estado: factura.estado,
      atendio: usuario.name,
      caja: caja.nombre,
    })
    .from(factura)
    .innerJoin(venta, eq(venta.id, factura.ventaId))
    .innerJoin(usuario, eq(usuario.id, venta.usuarioId))
    .leftJoin(caja, eq(caja.id, venta.cajaId))
    .where(donde.todas)
    .orderBy(desc(factura.numero))
    .limit(FACTURAS_POR_PAGINA + 1)
    .offset((Math.max(1, pagina) - 1) * FACTURAS_POR_PAGINA);

  const [resumen] = await db
    .select({
      cantidad: sql<number>`count(*)`,
      totalCentavos: sql<number>`coalesce(sum(${factura.totalCentavos}), 0)`,
    })
    .from(factura)
    .innerJoin(venta, eq(venta.id, factura.ventaId))
    .where(donde.resumen);

  const numerar = await numeracion(db);
  return {
    filas: filas.slice(0, FACTURAS_POR_PAGINA).map((f) => ({
      ...f,
      numeroCompleto: numerar(f.numero),
    })),
    hayMas: filas.length > FACTURAS_POR_PAGINA,
    resumen: {
      cantidad: Number(resumen?.cantidad ?? 0),
      totalCentavos: Number(resumen?.totalCentavos ?? 0),
    },
  };
}

/** Tope de filas por exportación (un año de un local pequeño cabe). */
export const MAXIMO_EXPORTAR = 20_000;

/** Todas las facturas que cumplen los filtros, con el detalle para Excel. */
export async function facturasParaExportar(
  db: DbOTx,
  filtros: FiltrosFacturas,
) {
  const anulo = alias(usuario, "anulo");
  const filas = await db
    .select({
      numero: factura.numero,
      emitidaEn: factura.emitidaEn,
      clienteNombre: factura.clienteNombre,
      clienteIdentificacion: factura.clienteIdentificacion,
      subtotalCentavos: factura.subtotalCentavos,
      descuentoCentavos: factura.descuentoCentavos,
      ivaBp: factura.ivaBp,
      ivaCentavos: factura.ivaCentavos,
      totalCentavos: factura.totalCentavos,
      formaPago: factura.formaPago,
      estado: factura.estado,
      motivoAnulacion: factura.motivoAnulacion,
      anuladaEn: factura.anuladaEn,
      anuladaPor: anulo.name,
      cobro: usuario.name,
      caja: caja.nombre,
    })
    .from(factura)
    .innerJoin(venta, eq(venta.id, factura.ventaId))
    .innerJoin(usuario, eq(usuario.id, venta.usuarioId))
    .leftJoin(caja, eq(caja.id, venta.cajaId))
    .leftJoin(anulo, eq(anulo.id, factura.anuladaPor))
    .where(condicionesDeFacturas(filtros).todas)
    .orderBy(asc(factura.numero))
    .limit(MAXIMO_EXPORTAR);
  const numerar = await numeracion(db);
  return filas.map((f) => ({ ...f, numeroCompleto: numerar(f.numero) }));
}

export type FacturaExportada = Awaited<
  ReturnType<typeof facturasParaExportar>
>[number];
