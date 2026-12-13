/**
 * Cuentas por mesa: se abre la cuenta, se agregan rondas y se cobra al
 * final con cobrarPedido (la misma venta atómica que la venta rápida).
 */
import { and, asc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  ajusteLocal,
  insumo,
  mesa,
  pedidoMesa,
  pedidoMesaItem,
  producto,
  usuario,
} from "@/db/esquema";
import { calcularTotales } from "@/lib/dinero";
import { aplicarPromociones } from "@/lib/promociones";
import { avisarQuitado } from "./avisos";
import { ErrorDeNegocio, esValorRepetido } from "./errores";
import { crearOrden } from "./preparacion";
import { reglasActivas } from "./promociones";
import { agruparLineas, cobrarPedido, type PedidoACobrar } from "./ventas";

/** Mesas activas con su cuenta abierta (si hay): lo que ve caja de un vistazo. */
export async function listarMesas(db: DbOTx) {
  const [mesas, abiertas, ajustes, lineas, reglas] = await Promise.all([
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
      })
      .from(pedidoMesa)
      .innerJoin(usuario, eq(usuario.id, pedidoMesa.abiertoPor))
      .leftJoin(pedidoMesaItem, eq(pedidoMesaItem.pedidoId, pedidoMesa.id))
      .where(eq(pedidoMesa.estado, "abierto"))
      .groupBy(pedidoMesa.id),
    db
      .select({ ivaBp: ajusteLocal.ivaBp })
      .from(ajusteLocal)
      .where(eq(ajusteLocal.id, 1)),
    // Lo de cada cuenta abierta, para sumar con el precio de hoy (con promoción).
    db
      .select({
        pedidoId: pedidoMesaItem.pedidoId,
        id: producto.id,
        categoriaId: producto.categoriaId,
        precioCentavos: producto.precioCentavos,
        cantidad: pedidoMesaItem.cantidad,
      })
      .from(pedidoMesaItem)
      .innerJoin(pedidoMesa, eq(pedidoMesa.id, pedidoMesaItem.pedidoId))
      .innerJoin(producto, eq(producto.id, pedidoMesaItem.productoId))
      .where(eq(pedidoMesa.estado, "abierto")),
    reglasActivas(db),
  ]);
  const ahora = new Date();
  const subtotales = new Map<number, number>();
  for (const l of lineas) {
    const precio = aplicarPromociones(l, reglas, ahora).precioCentavos;
    subtotales.set(
      l.pedidoId,
      (subtotales.get(l.pedidoId) ?? 0) + precio * l.cantidad,
    );
  }
  const iva = ajustes[0]?.ivaBp ?? 0;
  const porMesa = new Map(abiertas.map((a) => [a.mesaId, a]));
  return mesas.map((m) => {
    const a = porMesa.get(m.id);
    return {
      id: m.id,
      nombre: m.nombre,
      capacidad: m.capacidad,
      /** Es una parte de una mesa dividida. */
      esParte: m.padreId !== null,
      cuenta: a
        ? {
            pedidoId: a.pedidoId,
            abiertoEn: a.abiertoEn,
            mesero: a.mesero,
            productos: Number(a.productos),
            totalCentavos: calcularTotales(
              (subtotales.get(a.pedidoId) ?? 0) > 0
                ? [
                    {
                      precioUnitarioCentavos: subtotales.get(a.pedidoId) ?? 0,
                      cantidad: 1,
                    },
                  ]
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
  /** Productos de un mismo helado armado llevan el mismo grupo. */
  grupo?: string | null;
  /** Ingredientes que el cliente no quiere (ids de insumo). */
  sin?: number[] | null;
};

/** Agrega una ronda a la cuenta. Todos los productos de la ronda llevan la misma hora. */
export async function agregarRonda(
  db: DbOTx,
  pedidoId: number,
  lineas: LineaRonda[],
  usuarioId: string,
) {
  const cuenta = await exigirAbierta(db, pedidoId);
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
  const [m] = await db
    .select({ nombre: mesa.nombre })
    .from(mesa)
    .where(eq(mesa.id, cuenta.mesaId));
  // La ronda y su orden para preparación, juntas o ninguna.
  await db.transaction(async (tx) => {
    await tx.insert(pedidoMesaItem).values(
      lineas.map((l) => ({
        pedidoId,
        productoId: l.productoId,
        cantidad: l.cantidad,
        nota: l.nota?.trim() || null,
        grupo: l.grupo || null,
        sin: l.sin?.length ? l.sin : null,
        usuarioId,
        creadoEn: ahora,
      })),
    );
    await crearOrden(tx, {
      lineas,
      origen: "mesa",
      destino: m?.nombre ?? "Mesa",
      pedidoMesaId: pedidoId,
      usuarioId,
    });
  });
}

/** Nombre de la mesa de una cuenta y del producto, para el aviso. */
async function contextoDeQuitar(
  db: DbOTx,
  pedidoId: number,
  productoId: number,
) {
  const [fila] = await db
    .select({ mesa: mesa.nombre })
    .from(pedidoMesa)
    .innerJoin(mesa, eq(mesa.id, pedidoMesa.mesaId))
    .where(eq(pedidoMesa.id, pedidoId));
  const [p] = await db
    .select({ nombre: producto.nombre })
    .from(producto)
    .where(eq(producto.id, productoId));
  return {
    mesa: fila?.mesa ?? "una mesa",
    producto: p?.nombre ?? "un producto",
  };
}

/**
 * Quitar de una cuenta lo que ya se pidió: se puede (el cliente cambió de
 * idea, se equivocaron), pero queda un aviso para administración.
 */
export async function quitarDeCuenta(db: DbOTx, itemId: number, quien: string) {
  await db.transaction(async (tx) => {
    const item = await tx.query.pedidoMesaItem.findFirst({
      where: eq(pedidoMesaItem.id, itemId),
    });
    if (!item) return;
    await exigirAbierta(tx, item.pedidoId);
    const c = await contextoDeQuitar(tx, item.pedidoId, item.productoId);
    await tx.delete(pedidoMesaItem).where(eq(pedidoMesaItem.id, itemId));
    await avisarQuitado(tx, {
      quien,
      que: `${item.cantidad} × ${c.producto}`,
      mesa: c.mesa,
    });
  });
}

/** Quita de la cuenta un helado armado: todas las partes del grupo. */
export async function quitarGrupoDeCuenta(
  db: DbOTx,
  pedidoId: number,
  grupo: string,
  quien: string,
) {
  await db.transaction(async (tx) => {
    await exigirAbierta(tx, pedidoId);
    const borrados = await tx
      .delete(pedidoMesaItem)
      .where(
        and(
          eq(pedidoMesaItem.pedidoId, pedidoId),
          eq(pedidoMesaItem.grupo, grupo),
        ),
      )
      .returning({ productoId: pedidoMesaItem.productoId });
    if (!borrados[0]) return;
    const c = await contextoDeQuitar(tx, pedidoId, borrados[0].productoId);
    await avisarQuitado(tx, {
      quien,
      que: "un helado armado",
      mesa: c.mesa,
    });
  });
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
  const [filas, ajustes, reglas] = await Promise.all([
    db
      .select({
        id: pedidoMesaItem.id,
        productoId: pedidoMesaItem.productoId,
        categoriaId: producto.categoriaId,
        nombre: producto.nombre,
        imagenUrl: producto.imagenUrl,
        precioUnitarioCentavos: producto.precioCentavos,
        cantidad: pedidoMesaItem.cantidad,
        nota: pedidoMesaItem.nota,
        grupo: pedidoMesaItem.grupo,
        sin: pedidoMesaItem.sin,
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
    reglasActivas(db),
  ]);
  // Nombres de lo que el cliente no quiso, para «sin barquillos».
  const quitados = [...new Set(filas.flatMap((f) => f.sin ?? []))];
  const nombreInsumo = new Map(
    quitados.length
      ? (
          await db
            .select({ id: insumo.id, nombre: insumo.nombre })
            .from(insumo)
            .where(inArray(insumo.id, quitados))
        ).map((x) => [x.id, x.nombre.toLowerCase()])
      : [],
  );
  // El precio de hoy, con promoción si toca (el mismo que se cobrará).
  const ahora = new Date();
  const items = filas.map(({ categoriaId, sin, ...i }) => {
    const r = aplicarPromociones(
      {
        id: i.productoId,
        categoriaId,
        precioCentavos: i.precioUnitarioCentavos,
      },
      reglas,
      ahora,
    );
    return {
      ...i,
      precioUnitarioCentavos: r.precioCentavos,
      promocion: r.promocion?.etiqueta ?? r.promocion?.titulo ?? null,
      sinTexto: (sin ?? [])
        .flatMap((id) => {
          const n = nombreInsumo.get(id);
          return n ? [`sin ${n}`] : [];
        })
        .join(", "),
    };
  });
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
/** Lo pedido en una cuenta, como líneas para cobrar. */
export function lineasDeCuenta(db: DbOTx, pedidoId: number) {
  return db
    .select({
      productoId: pedidoMesaItem.productoId,
      cantidad: pedidoMesaItem.cantidad,
      nota: pedidoMesaItem.nota,
      grupo: pedidoMesaItem.grupo,
      sin: pedidoMesaItem.sin,
    })
    .from(pedidoMesaItem)
    .where(eq(pedidoMesaItem.pedidoId, pedidoId))
    .orderBy(asc(pedidoMesaItem.id));
}

export async function cobrarMesa(
  db: DbOTx,
  pedidoId: number,
  datos: Omit<PedidoACobrar, "lineas" | "pedidoMesaId">,
) {
  await exigirAbierta(db, pedidoId);
  const items = await lineasDeCuenta(db, pedidoId);
  if (items.length === 0) throw new ErrorDeNegocio("La cuenta está vacía.");
  return cobrarPedido(db, { ...datos, lineas: items, pedidoMesaId: pedidoId });
}

/**
 * Cambio de mesa: la gente se pasa a otra mesa.
 * - Si la otra está libre, la cuenta se mueve tal cual.
 * - Si está ocupada, las cuentas se juntan: todo lo pedido pasa a la
 *   cuenta de la otra mesa y esta queda libre.
 * Devuelve el id de la mesa de destino.
 */
export async function cambiarDeMesa(
  db: DbOTx,
  pedidoId: number,
  mesaDestinoId: number,
) {
  return db.transaction(async (tx) => {
    const origen = await exigirAbierta(tx, pedidoId);
    if (origen.mesaId === mesaDestinoId)
      throw new ErrorDeNegocio("La cuenta ya está en esa mesa.");
    const destino = await tx.query.mesa.findFirst({
      where: eq(mesa.id, mesaDestinoId),
    });
    if (!destino?.activa)
      throw new ErrorDeNegocio("Esa mesa no está disponible.");
    const ocupada = await cuentaAbierta(tx, mesaDestinoId);
    if (!ocupada) {
      await tx
        .update(pedidoMesa)
        .set({ mesaId: mesaDestinoId })
        .where(eq(pedidoMesa.id, pedidoId));
    } else {
      await tx
        .update(pedidoMesaItem)
        .set({ pedidoId: ocupada.id })
        .where(eq(pedidoMesaItem.pedidoId, pedidoId));
      await tx
        .update(pedidoMesa)
        .set({ estado: "cancelado", cerradoEn: new Date() })
        .where(eq(pedidoMesa.id, pedidoId));
    }
    return { mesaId: mesaDestinoId, juntadas: Boolean(ocupada) };
  });
}

// ─── Administración de mesas ────────────────────────────────────────────

function validarDatosMesa(datos: { nombre: string; capacidad: number }) {
  const nombre = datos.nombre.trim().replace(/\s+/g, " ");
  if (nombre.length < 1 || nombre.length > 30)
    throw new ErrorDeNegocio("Escribe un nombre de hasta 30 letras.");
  if (
    !Number.isInteger(datos.capacidad) ||
    datos.capacidad < 1 ||
    datos.capacidad > 40
  ) {
    throw new ErrorDeNegocio("La capacidad va de 1 a 40 personas.");
  }
  return { nombre, capacidad: datos.capacidad };
}

async function conNombreLibre<T>(fn: () => Promise<T>) {
  try {
    return await fn();
  } catch (error) {
    if (esValorRepetido(error))
      throw new ErrorDeNegocio("Ya hay una mesa con ese nombre.");
    throw error;
  }
}

/** Todas las mesas para la pantalla de administración, con su estado. */
export async function mesasParaOrganizar(db: DbOTx) {
  const [todas, abiertas] = await Promise.all([
    db.select().from(mesa).orderBy(asc(mesa.orden), asc(mesa.nombre)),
    db
      .select({ mesaId: pedidoMesa.mesaId })
      .from(pedidoMesa)
      .where(eq(pedidoMesa.estado, "abierto")),
  ]);
  const ocupadas = new Set(abiertas.map((a) => a.mesaId));
  const partesActivas = (id: number) =>
    todas.filter((m) => m.padreId === id && m.activa);
  return {
    // En uso: las activas (incluidas las partes de una mesa dividida).
    enUso: todas
      .filter((m) => m.activa)
      .map((m) => ({
        ...m,
        ocupada: ocupadas.has(m.id),
        padre: todas.find((x) => x.id === m.padreId)?.nombre ?? null,
      })),
    // Divididas: se pueden volver a unir cuando todas sus partes están libres.
    divididas: todas
      .filter((m) => !m.activa && partesActivas(m.id).length > 0)
      .map((m) => ({
        ...m,
        partes: partesActivas(m.id).map((p) => p.nombre),
        sePuedeUnir: partesActivas(m.id).every((p) => !ocupadas.has(p.id)),
      })),
    // Quitadas: ni activas, ni divididas, ni partes viejas.
    quitadas: todas.filter(
      (m) =>
        !m.activa && m.padreId === null && partesActivas(m.id).length === 0,
    ),
  };
}

export async function crearMesa(
  db: DbOTx,
  datos: { nombre: string; capacidad: number },
) {
  const d = validarDatosMesa(datos);
  const [{ maximo }] = await db
    .select({ maximo: sql<number>`coalesce(max(${mesa.orden}), 0)` })
    .from(mesa);
  return conNombreLibre(async () => {
    const [m] = await db
      .insert(mesa)
      .values({ ...d, orden: Number(maximo) + 1 })
      .returning({ id: mesa.id });
    return m.id;
  });
}

export async function editarMesa(
  db: DbOTx,
  id: number,
  datos: { nombre: string; capacidad: number },
) {
  const d = validarDatosMesa(datos);
  await conNombreLibre(() => db.update(mesa).set(d).where(eq(mesa.id, id)));
}

/** Deja de usar una mesa (no se borra: guarda el historial de cuentas). */
export async function quitarMesa(db: DbOTx, id: number) {
  const m = await db.query.mesa.findFirst({ where: eq(mesa.id, id) });
  if (!m) throw new ErrorDeNegocio("La mesa no existe.");
  if (m.padreId !== null)
    throw new ErrorDeNegocio(
      "Es parte de una mesa dividida: une la mesa en vez de quitarla.",
    );
  if (await cuentaAbierta(db, id))
    throw new ErrorDeNegocio(
      "La mesa tiene una cuenta abierta: cóbrala o cámbiala de mesa.",
    );
  await db.update(mesa).set({ activa: false }).where(eq(mesa.id, id));
}

export async function volverAUsarMesa(db: DbOTx, id: number) {
  await db
    .update(mesa)
    .set({ activa: true })
    .where(and(eq(mesa.id, id), sql`${mesa.padreId} is null`));
}

/** «Mesa 7» → «Mesa 7A»; «Barra» → «Barra A». */
export function nombreDeParte(nombre: string, i: number) {
  const letra = String.fromCharCode(65 + i);
  return /\d$/.test(nombre) ? `${nombre}${letra}` : `${nombre} ${letra}`;
}

/** Reparte los asientos: 8 en 2 → 4 y 4; 7 en 2 → 4 y 3. */
export function repartirCapacidad(capacidad: number, partes: number) {
  return Array.from(
    { length: partes },
    (_, i) => Math.floor(capacidad / partes) + (i < capacidad % partes ? 1 : 0),
  );
}

/**
 * Divide una mesa libre en 2 o 3 mesas más chicas. Si ya se había
 * dividido antes, reutiliza esas partes (mismo nombre, su historial).
 */
export async function dividirMesa(db: DbOTx, id: number, partes: number) {
  if (partes !== 2 && partes !== 3)
    throw new ErrorDeNegocio("Se divide en 2 o 3 mesas.");
  return db.transaction(async (tx) => {
    const m = await tx.query.mesa.findFirst({ where: eq(mesa.id, id) });
    if (!m?.activa) throw new ErrorDeNegocio("La mesa no está en uso.");
    if (m.padreId !== null)
      throw new ErrorDeNegocio("Ya es parte de otra mesa.");
    if (m.capacidad < partes * 2) {
      throw new ErrorDeNegocio(
        `Una mesa de ${m.capacidad} no alcanza para ${partes} mesas de al menos 2 personas.`,
      );
    }
    if (await cuentaAbierta(tx, id))
      throw new ErrorDeNegocio(
        "La mesa tiene una cuenta abierta: cóbrala o cámbiala antes.",
      );
    const asientos = repartirCapacidad(m.capacidad, partes);
    const viejas = await tx.select().from(mesa).where(eq(mesa.padreId, id));
    for (const [i, capacidad] of asientos.entries()) {
      const nombre = nombreDeParte(m.nombre, i);
      const vieja = viejas.find((v) => v.nombre === nombre);
      if (vieja) {
        await tx
          .update(mesa)
          .set({ activa: true, capacidad, orden: m.orden })
          .where(eq(mesa.id, vieja.id));
      } else {
        await conNombreLibre(() =>
          tx
            .insert(mesa)
            .values({ nombre, capacidad, orden: m.orden, padreId: id }),
        );
      }
    }
    await tx.update(mesa).set({ activa: false }).where(eq(mesa.id, id));
  });
}

/** Une otra vez una mesa dividida. Todas sus partes deben estar libres. */
export async function unirMesa(db: DbOTx, id: number) {
  return db.transaction(async (tx) => {
    const partes = await tx
      .select({ id: mesa.id, nombre: mesa.nombre })
      .from(mesa)
      .where(and(eq(mesa.padreId, id), eq(mesa.activa, true)));
    if (partes.length === 0)
      throw new ErrorDeNegocio("Esta mesa no está dividida.");
    const [ocupada] = await tx
      .select({ id: pedidoMesa.id })
      .from(pedidoMesa)
      .where(
        and(
          inArray(
            pedidoMesa.mesaId,
            partes.map((p) => p.id),
          ),
          eq(pedidoMesa.estado, "abierto"),
        ),
      );
    if (ocupada)
      throw new ErrorDeNegocio(
        "Una de las partes tiene una cuenta abierta: cóbrala o cámbiala antes de unir.",
      );
    await tx
      .update(mesa)
      .set({ activa: false })
      .where(
        and(eq(mesa.padreId, id), isNotNull(mesa.padreId), ne(mesa.id, id)),
      );
    await tx.update(mesa).set({ activa: true }).where(eq(mesa.id, id));
  });
}
