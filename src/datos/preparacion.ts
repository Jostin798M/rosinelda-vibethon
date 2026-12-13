import {
  and,
  desc,
  eq,
  gt,
  inArray,
  isNotNull,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  categoria,
  insumo,
  type OrigenOrden,
  ordenPreparacion,
  type PlatoOrden,
  producto,
} from "@/db/esquema";
import {
  diaEcuador,
  estimar,
  inicioDe,
  restante,
  segundosDeCategoria,
  segundosDeLinea,
  trabajoDeOrden,
} from "@/lib/preparacion";

type LineaOrden = {
  productoId: number;
  cantidad: number;
  nota?: string | null;
  grupo?: string | null;
  sin?: number[] | null;
};

const HORAS_VIGENTE = 12 * 3_600_000;

/** Pendientes de las últimas 12 h, o programadas para más adelante. */
function vigentes(ahora: number) {
  const desde = new Date(ahora - HORAS_VIGENTE);
  return and(
    isNull(ordenPreparacion.listoEn),
    or(
      gt(ordenPreparacion.creadoEn, desde),
      gt(ordenPreparacion.programadaPara, desde),
    ),
  );
}

/**
 * Crea la orden que aparece en la pantalla de preparación, con su número
 * del día y su tiempo estimado. Va dentro de la transacción del cobro (o
 * de la ronda de la mesa): si algo falla, no queda una orden suelta.
 */
export async function crearOrden(
  db: DbOTx,
  o: {
    lineas: LineaOrden[];
    origen: OrigenOrden;
    destino: string;
    ventaId?: number;
    pedidoMesaId?: number;
    nota?: string | null;
    usuarioId: string;
    entrega?: "retiro" | "domicilio" | null;
    programadaPara?: number | null;
  },
) {
  const ids = [...new Set(o.lineas.map((l) => l.productoId))];
  const sinIds = [...new Set(o.lineas.flatMap((l) => l.sin ?? []))];
  const [productos, insumos, pendientes] = await Promise.all([
    db
      .select({
        id: producto.id,
        nombre: producto.nombre,
        categoria: categoria.slug,
      })
      .from(producto)
      .leftJoin(categoria, eq(categoria.id, producto.categoriaId))
      .where(inArray(producto.id, ids)),
    sinIds.length
      ? db
          .select({ id: insumo.id, nombre: insumo.nombre })
          .from(insumo)
          .where(inArray(insumo.id, sinIds))
      : Promise.resolve([]),
    db
      .select({
        creadoEn: ordenPreparacion.creadoEn,
        estimadoSeg: ordenPreparacion.estimadoSeg,
        programadaPara: ordenPreparacion.programadaPara,
      })
      .from(ordenPreparacion)
      .where(vigentes(Date.now())),
  ]);
  const prod = new Map(productos.map((p) => [p.id, p]));
  const nombreInsumo = new Map(insumos.map((i) => [i.id, i.nombre]));
  const sinDe = (l: LineaOrden) =>
    (l.sin ?? []).map((id) => nombreInsumo.get(id)).filter((n) => n != null);

  // Las partes de un helado armado se preparan como un solo plato.
  const platos: PlatoOrden[] = [];
  const segundos: number[] = [];
  const grupos = new Map<string, { plato: PlatoOrden; seg: number }>();
  for (const l of o.lineas) {
    const p = prod.get(l.productoId);
    const nombre = p?.nombre ?? "Producto";
    const base = segundosDeCategoria(p?.categoria);
    const sin = sinDe(l);
    if (l.grupo) {
      let g = grupos.get(l.grupo);
      if (!g) {
        g = {
          plato: { nombre: "Helado armado", cantidad: 1, partes: [] },
          seg: 0,
        };
        grupos.set(l.grupo, g);
        platos.push(g.plato);
      }
      g.plato.partes?.push(
        l.cantidad > 1 ? `${l.cantidad} × ${nombre}` : nombre,
      );
      g.seg += base * l.cantidad;
      if (sin.length) g.plato.sin = [...(g.plato.sin ?? []), ...sin];
      if (l.nota) g.plato.nota = l.nota;
    } else {
      platos.push({
        nombre,
        cantidad: l.cantidad,
        ...(sin.length ? { sin } : {}),
        ...(l.nota ? { nota: l.nota } : {}),
      });
      segundos.push(segundosDeLinea(base, l.cantidad));
    }
  }
  for (const g of grupos.values()) segundos.push(g.seg);

  const ahora = Date.now();
  // La cola: lo que les falta a las órdenes que ya están corriendo (las
  // programadas que aún no empiezan no hacen esperar a nadie).
  const cola = pendientes.reduce((s, p) => {
    const inicio = inicioDe({
      creadoEn: p.creadoEn.getTime(),
      estimadoSeg: p.estimadoSeg,
      programadaPara: p.programadaPara?.getTime() ?? null,
    });
    return inicio > ahora ? s : s + restante(inicio, p.estimadoSeg, ahora);
  }, 0);
  const trabajo = trabajoDeOrden(segundos);
  // Para una hora futura, la cola de ahora no cuenta.
  const programada =
    o.programadaPara != null && o.programadaPara > ahora + trabajo * 1000
      ? o.programadaPara
      : null;
  const estimadoSeg = estimar(trabajo, programada ? 0 : cola);
  const dia = diaEcuador(ahora);
  const [ultimo] = await db
    .select({ n: sql<number>`coalesce(max(${ordenPreparacion.numero}), 0)` })
    .from(ordenPreparacion)
    .where(eq(ordenPreparacion.dia, dia));
  const [orden] = await db
    .insert(ordenPreparacion)
    .values({
      dia,
      numero: (ultimo?.n ?? 0) + 1,
      origen: o.origen,
      ventaId: o.ventaId ?? null,
      pedidoMesaId: o.pedidoMesaId ?? null,
      destino: o.destino,
      platos,
      nota: o.nota?.trim() || null,
      estimadoSeg,
      usuarioId: o.usuarioId,
      creadoEn: new Date(ahora),
      entrega: o.entrega ?? null,
      programadaPara: programada ? new Date(programada) : null,
    })
    .returning({
      id: ordenPreparacion.id,
      numero: ordenPreparacion.numero,
      estimadoSeg: ordenPreparacion.estimadoSeg,
    });
  return orden;
}

const columnas = {
  id: ordenPreparacion.id,
  numero: ordenPreparacion.numero,
  origen: ordenPreparacion.origen,
  destino: ordenPreparacion.destino,
  platos: ordenPreparacion.platos,
  nota: ordenPreparacion.nota,
  estimadoSeg: ordenPreparacion.estimadoSeg,
  creadoEn: ordenPreparacion.creadoEn,
  listoEn: ordenPreparacion.listoEn,
  entrega: ordenPreparacion.entrega,
  programadaPara: ordenPreparacion.programadaPara,
};

/** Lo que muestra la pantalla: lo pendiente y lo que salió hace poco. */
export async function ordenesEnPantalla(db: DbOTx) {
  const ahora = Date.now();
  const [pendientes, listas] = await Promise.all([
    db
      .select(columnas)
      .from(ordenPreparacion)
      .where(vigentes(ahora))
      .orderBy(ordenPreparacion.creadoEn, ordenPreparacion.id),
    db
      .select(columnas)
      .from(ordenPreparacion)
      .where(
        and(
          isNotNull(ordenPreparacion.listoEn),
          isNull(ordenPreparacion.entregadoEn),
          gt(ordenPreparacion.listoEn, new Date(ahora - HORAS_VIGENTE)),
        ),
      )
      .orderBy(desc(ordenPreparacion.listoEn))
      .limit(30),
  ]);
  const plano = (o: (typeof pendientes)[number]) => {
    const x = {
      ...o,
      creadoEn: o.creadoEn.getTime(),
      listoEn: o.listoEn?.getTime() ?? null,
      programadaPara: o.programadaPara?.getTime() ?? null,
    };
    return { ...x, inicio: inicioDe(x) };
  };
  return {
    ahora,
    pendientes: pendientes.map(plano),
    listas: listas.map(plano),
  };
}
export type OrdenEnPantalla = Awaited<
  ReturnType<typeof ordenesEnPantalla>
>["pendientes"][number];

export async function marcarLista(db: DbOTx, id: number, usuarioId: string) {
  await db
    .update(ordenPreparacion)
    .set({ listoEn: new Date(), listoPor: usuarioId })
    .where(and(eq(ordenPreparacion.id, id), isNull(ordenPreparacion.listoEn)));
}

/**
 * El cliente ya se la llevó (o salió a domicilio): deja de verse en
 * «Listas para entregar» de Preparación y en la bandeja de la caja.
 */
export async function marcarEntregada(db: DbOTx, id: number) {
  await db
    .update(ordenPreparacion)
    .set({ entregadoEn: new Date() })
    .where(
      and(
        eq(ordenPreparacion.id, id),
        isNotNull(ordenPreparacion.listoEn),
        isNull(ordenPreparacion.entregadoEn),
      ),
    );
}

/** Por si se marcó lista la que no era: se puede devolver unos minutos. */
export async function devolverAPendiente(db: DbOTx, id: number) {
  await db
    .update(ordenPreparacion)
    .set({ listoEn: null, listoPor: null })
    .where(
      and(
        eq(ordenPreparacion.id, id),
        isNull(ordenPreparacion.entregadoEn),
        gt(ordenPreparacion.listoEn, new Date(Date.now() - 15 * 60_000)),
      ),
    );
}

/** La orden de una venta (para decirle el número al cliente). */
export async function ordenDeVenta(db: DbOTx, ventaId: number) {
  const [o] = await db
    .select({
      numero: ordenPreparacion.numero,
      estimadoSeg: ordenPreparacion.estimadoSeg,
      programadaPara: ordenPreparacion.programadaPara,
      entrega: ordenPreparacion.entrega,
    })
    .from(ordenPreparacion)
    .where(eq(ordenPreparacion.ventaId, ventaId))
    .limit(1);
  return o ?? null;
}

/** Si se anula una venta, su orden pendiente ya no se prepara. */
export async function quitarOrdenDeVenta(db: DbOTx, ventaId: number) {
  await db
    .delete(ordenPreparacion)
    .where(
      and(
        eq(ordenPreparacion.ventaId, ventaId),
        isNull(ordenPreparacion.listoEn),
      ),
    );
}

/**
 * La pantalla de llamados (la TV del local): solo números. En preparación,
 * lo que ya empezó a prepararse; listos, lo que espera ser retirado (hasta
 * 30 min, por si nadie marcó la entrega).
 */
export async function numerosDeLlamado(db: DbOTx) {
  const ahora = Date.now();
  const [pendientes, listos] = await Promise.all([
    db
      .select({
        numero: ordenPreparacion.numero,
        creadoEn: ordenPreparacion.creadoEn,
        estimadoSeg: ordenPreparacion.estimadoSeg,
        programadaPara: ordenPreparacion.programadaPara,
      })
      .from(ordenPreparacion)
      .where(vigentes(ahora))
      .orderBy(ordenPreparacion.creadoEn),
    db
      .select({ numero: ordenPreparacion.numero })
      .from(ordenPreparacion)
      .where(
        and(
          isNotNull(ordenPreparacion.listoEn),
          isNull(ordenPreparacion.entregadoEn),
          gt(ordenPreparacion.listoEn, new Date(ahora - 30 * 60_000)),
        ),
      )
      .orderBy(desc(ordenPreparacion.listoEn))
      .limit(12),
  ]);
  return {
    preparando: pendientes
      .filter(
        (o) =>
          inicioDe({
            creadoEn: o.creadoEn.getTime(),
            estimadoSeg: o.estimadoSeg,
            programadaPara: o.programadaPara?.getTime() ?? null,
          }) <= ahora,
      )
      .map((o) => o.numero)
      .slice(0, 16),
    listos: listos.map((o) => o.numero),
  };
}
export type NumerosDeLlamado = Awaited<ReturnType<typeof numerosDeLlamado>>;
