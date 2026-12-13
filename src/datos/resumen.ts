/**
 * Cifras del panel de gestión. Todo sale de las mismas tablas que la caja
 * y las facturas, con la misma regla: cuenta una venta si está
 * «completada» (las anuladas se muestran aparte). Así las cifras del
 * panel coinciden al centavo con las ventas registradas.
 *
 * Las fechas se agrupan en hora de Ecuador (UTC−5 todo el año).
 *
 * Quien pasa `usuarioId` recibe solo lo de esa persona: así arma su
 * resumen el cajero, sin ver lo del local.
 */
import {
  and,
  asc,
  desc,
  eq,
  gte,
  isNotNull,
  lt,
  lte,
  ne,
  type SQL,
  sql,
} from "drizzle-orm";
import type { DbOTx } from "@/db/conexion";
import {
  caja,
  insumo,
  METODOS_PAGO,
  type MetodoPago,
  movimientoInventario,
  pago,
  producto,
  turnoCaja,
  usuario,
  venta,
  ventaDetalle,
} from "@/db/esquema";

const HORA = 3_600_000;
const DIA = 24 * HORA;
const DESFASE = 5 * HORA;

import {
  NOMBRE_PERIODO_PANEL,
  PERIODOS_PANEL,
  type PeriodoPanel,
} from "@/lib/periodos";

export { NOMBRE_PERIODO_PANEL, PERIODOS_PANEL, type PeriodoPanel };

export type Rango = { desde: Date; hasta: Date };

/** Medianoche de Ecuador del día que contiene `ms`. */
export function inicioDelDia(ms: number) {
  return Math.floor((ms - DESFASE) / DIA) * DIA + DESFASE;
}

/** «2026-12-15» del día de Ecuador que contiene la fecha. */
export function claveDeDia(ms: number) {
  return new Date(ms - DESFASE).toISOString().slice(0, 10);
}

/**
 * El rango de cada periodo y con qué se compara:
 * - hoy y ayer: con el mismo día de la semana anterior (un viernes se
 *   parece a otro viernes, no a un jueves);
 * - 7 días: con los 7 anteriores;
 * - este mes: con los mismos días del mes pasado.
 * `hasta` es exclusivo. Hoy termina «ahora», y la comparación también
 * corta a la misma hora, para comparar parejo.
 */
export function rangoDePeriodo(periodo: PeriodoPanel, ahora = Date.now()) {
  const hoy = inicioDelDia(ahora);
  const transcurrido = ahora - hoy;
  let actual: Rango;
  let anterior: Rango;
  let comparacion: string;
  switch (periodo) {
    case "hoy":
      actual = { desde: new Date(hoy), hasta: new Date(ahora) };
      anterior = {
        desde: new Date(hoy - 7 * DIA),
        hasta: new Date(hoy - 7 * DIA + transcurrido),
      };
      comparacion = "el mismo día de la semana pasada, a esta hora";
      break;
    case "ayer":
      actual = { desde: new Date(hoy - DIA), hasta: new Date(hoy) };
      anterior = {
        desde: new Date(hoy - 8 * DIA),
        hasta: new Date(hoy - 7 * DIA),
      };
      comparacion = "el mismo día de la semana anterior";
      break;
    case "semana":
      actual = { desde: new Date(hoy - 6 * DIA), hasta: new Date(ahora) };
      anterior = {
        desde: new Date(hoy - 13 * DIA),
        hasta: new Date(hoy - 7 * DIA + transcurrido),
      };
      comparacion = "los 7 días anteriores";
      break;
    case "mes": {
      const local = new Date(ahora - DESFASE);
      const y = local.getUTCFullYear();
      const m = local.getUTCMonth();
      const inicio = Date.UTC(y, m, 1) + DESFASE;
      const inicioAnterior = Date.UTC(y, m - 1, 1) + DESFASE;
      const finAnterior = Math.min(inicioAnterior + (ahora - inicio), inicio);
      actual = { desde: new Date(inicio), hasta: new Date(ahora) };
      anterior = {
        desde: new Date(inicioAnterior),
        hasta: new Date(finAnterior),
      };
      comparacion = "los mismos días del mes pasado";
      break;
    }
  }
  const dias = Math.max(
    1,
    Math.round(
      (inicioDelDia(actual.hasta.getTime() - 1) - actual.desde.getTime()) / DIA,
    ) + 1,
  );
  return { periodo, actual, anterior, comparacion, dias };
}

export type RangoPanel = ReturnType<typeof rangoDePeriodo>;

function enRango(r: Rango, usuarioId?: string): SQL | undefined {
  return and(
    gte(venta.creadoEn, r.desde),
    lt(venta.creadoEn, r.hasta),
    usuarioId ? eq(venta.usuarioId, usuarioId) : undefined,
  );
}

const completada = eq(venta.estado, "completada");

/** Hora (0–23) y día («2026-12-15») de Ecuador, calculados en la base. */
const horaLocal = sql<number>`cast(strftime('%H', (${venta.creadoEn} - ${DESFASE}) / 1000, 'unixepoch') as integer)`;
const diaLocal = sql<string>`date((${venta.creadoEn} - ${DESFASE}) / 1000, 'unixepoch')`;

/** Totales del rango: lo vendido, cuántas ventas, descuentos, anuladas y forma de pago. */
export async function totalesDeVentas(db: DbOTx, r: Rango, usuarioId?: string) {
  const [[t], [a], metodos, [promo]] = await Promise.all([
    db
      .select({
        total: sql<number>`coalesce(sum(${venta.totalCentavos}), 0)`,
        ventas: sql<number>`count(*)`,
        descuentos: sql<number>`coalesce(sum(${venta.descuentoCentavos}), 0)`,
        iva: sql<number>`coalesce(sum(${venta.ivaCentavos}), 0)`,
      })
      .from(venta)
      .where(and(completada, enRango(r, usuarioId))),
    db
      .select({
        total: sql<number>`coalesce(sum(${venta.totalCentavos}), 0)`,
        ventas: sql<number>`count(*)`,
      })
      .from(venta)
      .where(and(eq(venta.estado, "anulada"), enRango(r, usuarioId))),
    // Cada venta tiene un único pago aprobado (lo garantiza la base).
    db
      .select({
        metodo: pago.metodo,
        total: sql<number>`coalesce(sum(${pago.montoCentavos}), 0)`,
        ventas: sql<number>`count(*)`,
      })
      .from(pago)
      .innerJoin(venta, eq(venta.id, pago.ventaId))
      .where(
        and(eq(pago.estado, "aprobado"), completada, enRango(r, usuarioId)),
      )
      .groupBy(pago.metodo),
    // Lo que el cliente se ahorró por promociones (precio normal − cobrado).
    db
      .select({
        ahorro: sql<number>`coalesce(sum((${ventaDetalle.precioNormalCentavos} - ${ventaDetalle.precioUnitarioCentavos}) * ${ventaDetalle.cantidad}), 0)`,
      })
      .from(ventaDetalle)
      .innerJoin(venta, eq(venta.id, ventaDetalle.ventaId))
      .where(
        and(
          completada,
          isNotNull(ventaDetalle.precioNormalCentavos),
          enRango(r, usuarioId),
        ),
      ),
  ]);
  const total = Number(t?.total ?? 0);
  const ventas = Number(t?.ventas ?? 0);
  return {
    totalCentavos: total,
    ventas,
    ticketPromedioCentavos: ventas > 0 ? Math.round(total / ventas) : 0,
    descuentosCentavos: Number(t?.descuentos ?? 0),
    ahorroPromocionesCentavos: Number(promo?.ahorro ?? 0),
    ivaCentavos: Number(t?.iva ?? 0),
    anuladas: {
      ventas: Number(a?.ventas ?? 0),
      totalCentavos: Number(a?.total ?? 0),
    },
    porMetodo: METODOS_PAGO.map((metodo: MetodoPago) => {
      const m = metodos.find((x) => x.metodo === metodo);
      return {
        metodo,
        totalCentavos: Number(m?.total ?? 0),
        ventas: Number(m?.ventas ?? 0),
      };
    }),
  };
}

export type TotalesDeVentas = Awaited<ReturnType<typeof totalesDeVentas>>;

export type PuntoSerie = {
  clave: string;
  etiqueta: string;
  totalCentavos: number;
  ventas: number;
};

/** Lo vendido por hora del día (un solo día). Horas 0–23. */
export async function ventasPorHora(db: DbOTx, r: Rango, usuarioId?: string) {
  const filas = await db
    .select({
      hora: horaLocal,
      total: sql<number>`sum(${venta.totalCentavos})`,
      ventas: sql<number>`count(*)`,
    })
    .from(venta)
    .where(and(completada, enRango(r, usuarioId)))
    .groupBy(horaLocal);
  return Array.from({ length: 24 }, (_, h): PuntoSerie => {
    const f = filas.find((x) => Number(x.hora) === h);
    return {
      clave: String(h),
      etiqueta: `${h}:00`,
      totalCentavos: Number(f?.total ?? 0),
      ventas: Number(f?.ventas ?? 0),
    };
  });
}

const diaCorto = new Intl.DateTimeFormat("es-EC", {
  weekday: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Lo vendido por día, con todos los días del rango (los vacíos en 0). */
export async function ventasPorDia(db: DbOTx, r: Rango, usuarioId?: string) {
  const filas = await db
    .select({
      dia: diaLocal,
      total: sql<number>`sum(${venta.totalCentavos})`,
      ventas: sql<number>`count(*)`,
    })
    .from(venta)
    .where(and(completada, enRango(r, usuarioId)))
    .groupBy(diaLocal);
  const puntos: PuntoSerie[] = [];
  for (
    let d = inicioDelDia(r.desde.getTime());
    d < r.hasta.getTime();
    d += DIA
  ) {
    const clave = claveDeDia(d);
    const f = filas.find((x) => x.dia === clave);
    puntos.push({
      clave,
      etiqueta: diaCorto.format(new Date(d - DESFASE)).replace(".", ""),
      totalCentavos: Number(f?.total ?? 0),
      ventas: Number(f?.ventas ?? 0),
    });
  }
  return puntos;
}

/** Los productos más vendidos del rango, por unidades. */
export async function masVendidos(
  db: DbOTx,
  r: Rango,
  { limite = 8, usuarioId }: { limite?: number; usuarioId?: string } = {},
) {
  const unidades = sql<number>`sum(${ventaDetalle.cantidad})`;
  const filas = await db
    .select({
      productoId: ventaDetalle.productoId,
      // El nombre de hoy en el catálogo (si lo renombraron, se agrupa igual).
      nombre: producto.nombre,
      unidades,
      total: sql<number>`sum(${ventaDetalle.totalCentavos})`,
    })
    .from(ventaDetalle)
    .innerJoin(venta, eq(venta.id, ventaDetalle.ventaId))
    .innerJoin(producto, eq(producto.id, ventaDetalle.productoId))
    .where(and(completada, enRango(r, usuarioId)))
    .groupBy(ventaDetalle.productoId)
    .orderBy(desc(unidades), asc(producto.nombre))
    .limit(limite);
  return filas.map((f) => ({
    productoId: f.productoId,
    nombre: f.nombre,
    unidades: Number(f.unidades),
    totalCentavos: Number(f.total),
  }));
}

/**
 * Los sabores que más salieron, en gramos de helado descontados por las
 * ventas: cuentan las bolas sueltas y también las copas, porque su receta
 * descuenta los sabores que llevan. Las ventas anuladas no cuentan.
 */
export async function saboresMasVendidos(
  db: DbOTx,
  r: Rango,
  { limite = 8 }: { limite?: number } = {},
) {
  const gramos = sql<number>`-sum(${movimientoInventario.cantidad})`;
  const filas = await db
    .select({
      insumoId: insumo.id,
      nombre: insumo.nombre,
      gramos,
      ventas: sql<number>`count(distinct ${venta.id})`,
    })
    .from(movimientoInventario)
    .innerJoin(insumo, eq(insumo.id, movimientoInventario.insumoId))
    .innerJoin(venta, eq(venta.id, movimientoInventario.ventaId))
    .where(
      and(
        eq(movimientoInventario.tipo, "venta"),
        eq(insumo.tipo, "helado"),
        completada,
        enRango(r),
      ),
    )
    .groupBy(insumo.id)
    .orderBy(desc(gramos), asc(insumo.nombre))
    .limit(limite);
  return filas.map((f) => ({
    insumoId: f.insumoId,
    sabor: nombreDeSabor(f.nombre),
    gramos: Number(f.gramos),
    ventas: Number(f.ventas),
  }));
}

/** «Helado de mora» → «Mora»; «Bola de mora» → «Mora». */
export function nombreDeSabor(nombre: string) {
  return nombre
    .replace(/^(helado|bola) de /i, "")
    .replace(/^./, (l) => l.toUpperCase());
}

/** Lo que cobró cada persona en el rango (solo administración). */
export async function ventasPorCajero(db: DbOTx, r: Rango) {
  const total = sql<number>`sum(${venta.totalCentavos})`;
  const filas = await db
    .select({
      usuarioId: venta.usuarioId,
      nombre: usuario.name,
      avatar: usuario.image,
      ventas: sql<number>`count(*)`,
      total,
    })
    .from(venta)
    .innerJoin(usuario, eq(usuario.id, venta.usuarioId))
    .where(and(completada, enRango(r)))
    .groupBy(venta.usuarioId)
    .orderBy(desc(total));
  return filas.map((f) => ({
    ...f,
    ventas: Number(f.ventas),
    totalCentavos: Number(f.total),
  }));
}

/** Lo vendido en cada caja, de la que más vendió a la que menos. */
export async function ventasPorCaja(db: DbOTx, r: Rango) {
  const total = sql<number>`sum(${venta.totalCentavos})`;
  const filas = await db
    .select({
      cajaId: venta.cajaId,
      nombre: caja.nombre,
      ventas: sql<number>`count(*)`,
      total,
    })
    .from(venta)
    .leftJoin(caja, eq(caja.id, venta.cajaId))
    .where(and(completada, enRango(r)))
    .groupBy(venta.cajaId)
    .orderBy(desc(total));
  return filas.map((f) => ({
    ...f,
    nombre: f.nombre ?? "Sin caja",
    ventas: Number(f.ventas),
    totalCentavos: Number(f.total),
  }));
}

/** Materia prima en o bajo su mínimo, la más urgente primero. */
export async function insumosBajos(db: DbOTx, limite = 8) {
  const filas = await db
    .select({
      id: insumo.id,
      nombre: insumo.nombre,
      unidad: insumo.unidad,
      stock: insumo.stockActual,
      minimo: insumo.stockMinimo,
    })
    .from(insumo)
    .where(
      and(
        eq(insumo.activo, true),
        sql`${insumo.stockMinimo} > 0`,
        lte(insumo.stockActual, insumo.stockMinimo),
      ),
    )
    .orderBy(
      sql`cast(${insumo.stockActual} as real) / ${insumo.stockMinimo}`,
      asc(insumo.nombre),
    );
  return {
    total: filas.length,
    insumos: filas.slice(0, limite).map((f) => ({
      ...f,
      agotado: f.stock <= 0,
    })),
  };
}

/** Cierres del rango que no cuadraron. */
export async function cierresDescuadrados(db: DbOTx, r: Rango, limite = 5) {
  const filas = await db
    .select({
      turnoId: turnoCaja.id,
      caja: caja.nombre,
      cerradoEn: turnoCaja.cerradoEn,
      cerradoPor: usuario.name,
      esperado: turnoCaja.esperadoCentavos,
      contado: turnoCaja.contadoCentavos,
      nota: turnoCaja.nota,
      revision: turnoCaja.revision,
    })
    .from(turnoCaja)
    .innerJoin(caja, eq(caja.id, turnoCaja.cajaId))
    .leftJoin(usuario, eq(usuario.id, turnoCaja.cerradoPor))
    .where(
      and(
        eq(turnoCaja.estado, "cerrado"),
        isNotNull(turnoCaja.cerradoEn),
        gte(turnoCaja.cerradoEn, r.desde),
        lt(turnoCaja.cerradoEn, r.hasta),
        ne(turnoCaja.contadoCentavos, turnoCaja.esperadoCentavos),
      ),
    )
    .orderBy(desc(turnoCaja.cerradoEn))
    .limit(limite);
  return filas.map((f) => ({
    ...f,
    diferenciaCentavos: (f.contado ?? 0) - (f.esperado ?? 0),
  }));
}

/** Variación en porcentaje (redondeada), o null si antes no hubo nada. */
export function variacion(actual: number, anterior: number) {
  if (anterior <= 0) return null;
  return Math.round(((actual - anterior) / anterior) * 100);
}
