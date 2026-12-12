/**
 * Historial de demostración: unas dos semanas de ventas creíbles para que
 * el panel de gestión tenga qué mostrar (tendencia, comparaciones, horas
 * pico, cierres).
 *
 * No se inventan filas sueltas: cada venta pasa por `cobrarPedido`, la
 * misma función que usa la caja (stock, factura, pago, turno), y cada día
 * se abre y se cierra la caja con `abrirTurno` y `cerrarTurno`. Después se
 * corre la fecha de lo creado al momento que le toca. Así todo cuadra
 * igual que con ventas de verdad.
 *
 * Es determinista: la misma semilla da el mismo historial.
 */
import { and, eq, gt, inArray, isNull, lt, max, sql } from "drizzle-orm";
import {
  abrirTurno,
  cerrarTurno,
  entrarATurno,
  resumenDeTurno,
} from "@/datos/cajas";
import { ErrorDeNegocio } from "@/datos/errores";
import {
  darDeBajaLote,
  registrarAjuste,
  registrarIngreso,
  registrarMerma,
} from "@/datos/inventario";
import { repartir, revisarDescuadre } from "@/datos/revision";
import { anularVenta, cobrarPedido } from "@/datos/ventas";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { DENOMINACIONES } from "@/lib/cajas";
import { costoDeCompra } from "./costos";

const MINUTO = 60_000;
const HORA = 60 * MINUTO;
const DIA = 24 * HORA;
const DESFASE = 5 * HORA;

const SABORES_HISTORIAL = [
  "Helado de mora",
  "Helado de fresa",
  "Helado de chocolate",
  "Helado de vainilla",
  "Helado de coco",
  "Helado de maracuyá",
];
const FRUTAS_HISTORIAL = ["Fresa", "Banano", "Papaya", "Mango", "Mora"];

/** Lo que se pierde sin explicación cada semana (lo demás, poco). */
const FUGA: Record<string, number> = {
  Nutella: 0.07,
  "Crema chantilly": 0.05,
  "Salsa de chocolate": 0.04,
  Grageas: 0.04,
  "Helado de chocolate": 0.03,
};

/** Generador pseudoaleatorio con semilla (mulberry32). */
function azar(semilla: number) {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let x = a;
    x = Math.imul(x ^ (x >>> 15), x | 1);
    x ^= x + Math.imul(x ^ (x >>> 7), x | 61);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function elegir<T>(r: () => number, opciones: readonly [T, number][]) {
  const total = opciones.reduce((s, [, p]) => s + p, 0);
  let x = r() * total;
  for (const [valor, peso] of opciones) {
    x -= peso;
    if (x <= 0) return valor;
  }
  return opciones[opciones.length - 1][0];
}

/** El local abre de 9:00 a 19:45; la tarde es la hora del helado. */
const PESO_HORA: [number, number][] = [
  [9, 3],
  [10, 5],
  [11, 7],
  [12, 8],
  [13, 9],
  [14, 12],
  [15, 15],
  [16, 16],
  [17, 13],
  [18, 9],
  [19, 4],
];

/** Domingo = 0. Fines de semana y viernes se vende más. */
const PESO_DIA = [1.7, 0.7, 0.85, 0.9, 1, 1.3, 1.8];

/** Lo que más se pide, por categoría. */
const PESO_CATEGORIA: Record<string, number> = {
  copas: 9,
  conos: 7,
  bebidas: 5,
  fruteria: 4,
  dulces: 4,
  cafeteria: 3,
  "para-comer": 2,
  tradicional: 2,
  toppings: 1.5,
};

const MOTIVOS_ANULACION = [
  "El cliente cambió de pedido",
  "Se registró dos veces",
  "Producto equivocado en el pedido",
];

/** El conteo de billetes y monedas que suma exactamente ese monto. */
function conteoExacto(centavos: number) {
  const conteo: Record<string, number> = {};
  let resto = centavos;
  for (const d of DENOMINACIONES) {
    if (d.clave === "b1") continue; // los dólares van en moneda
    const n = Math.floor(resto / d.valorCentavos);
    if (n > 0) {
      conteo[d.clave] = n;
      resto -= n * d.valorCentavos;
    }
  }
  return conteo;
}

/** Con cuánto paga el cliente: el siguiente billete redondo. */
function recibido(r: () => number, total: number) {
  const opciones = [100, 500, 1000, 2000].map((b) => Math.ceil(total / b) * b);
  return r() < 0.25 ? total : opciones[Math.floor(r() * opciones.length)];
}

export type ResumenHistorial = {
  dias: number;
  ventas: number;
  anuladas: number;
  cierres: number;
  descuadres: number;
};

export async function cargarHistorial(
  db: Db,
  {
    dias = 14,
    ahora = Date.now(),
    semilla = 2026,
    /** Foto del comprobante para las transferencias; sin ella, no hay. */
    comprobanteUrl = null,
    /** Revisar los descuadres viejos (el más reciente queda pendiente). */
    revisar = true,
    alAvanzar,
  }: {
    dias?: number;
    ahora?: number;
    semilla?: number;
    comprobanteUrl?: string | null;
    revisar?: boolean;
    alAvanzar?: (dia: string, ventas: number) => void;
  } = {},
): Promise<ResumenHistorial> {
  const r = azar(semilla);
  const usuarios = await db.select().from(t.usuario);
  const admin = usuarios.find((u) => u.role === "admin");
  const [mayra, luis] = usuarios.filter((u) => u.role === "cajero");
  if (!admin || !mayra || !luis)
    throw new Error("Faltan los usuarios de la semilla.");
  const cajas = await db.select().from(t.caja).orderBy(t.caja.orden);
  if (cajas.length < 2) throw new Error("Faltan las cajas de la semilla.");

  const productos = await db
    .select({ id: t.producto.id, categoria: t.categoria.slug })
    .from(t.producto)
    .innerJoin(t.categoria, eq(t.categoria.id, t.producto.categoriaId))
    .where(
      and(
        eq(t.producto.activo, true),
        inArray(
          t.producto.id,
          db.selectDistinct({ id: t.receta.productoId }).from(t.receta),
        ),
      ),
    );
  const opcionesProducto = productos.map(
    (p) => [p.id, PESO_CATEGORIA[p.categoria] ?? 1] as [number, number],
  );
  const inicial = new Map(
    (
      await db
        .select({
          id: t.insumo.id,
          nombre: t.insumo.nombre,
          tipo: t.insumo.tipo,
          unidad: t.insumo.unidad,
          stock: t.insumo.stockActual,
          minimo: t.insumo.stockMinimo,
          vida: t.insumo.vidaUtilDias,
        })
        .from(t.insumo)
    ).map((i) => [i.id, i]),
  );
  const idDe = new Map([...inicial.values()].map((i) => [i.nombre, i.id]));
  const stockDe = async (id: number) =>
    (
      await db
        .select({ s: t.insumo.stockActual })
        .from(t.insumo)
        .where(eq(t.insumo.id, id))
    )[0]?.s ?? 0;

  const hoy = Math.floor((ahora - DESFASE) / DIA) * DIA + DESFASE;
  // El inventario inicial llegó la víspera del primer día.
  const llegada = hoy - dias * DIA + 8 * HORA;
  for (const i of inicial.values())
    await db
      .update(t.loteInsumo)
      .set({
        entradaEn: new Date(llegada),
        expiraEn: i.vida ? new Date(llegada + i.vida * DIA) : null,
      })
      .where(eq(t.loteInsumo.insumoId, i.id));
  // Los cierres que no cuadran: hace 3 días faltó, hace 6 sobró.
  const descuadre = new Map<number, [number, string]>([
    [3, [-250, "Creo que di mal un vuelto en la tarde"]],
    [6, [100, "Un cliente dejó el cambio"]],
    [10, [-150, "Conté dos veces y me sale igual"]],
  ]);
  const resumen: ResumenHistorial = {
    dias: 0,
    ventas: 0,
    anuladas: 0,
    cierres: 0,
    descuadres: 0,
  };

  for (let atras = dias - 1; atras >= 0; atras--) {
    const dia = hoy - atras * DIA;
    const semana = new Date(dia - DESFASE).getUTCDay();
    const apertura = dia + 9 * HORA - 10 * MINUTO;
    if (atras === 0 && ahora < dia + 9 * HORA + 30 * MINUTO) break;
    resumen.dias++;

    // Reposición de la mañana: lo que bajó mucho vuelve a lo inicial.
    const [{ ultimo }] = await db
      .select({ ultimo: max(t.movimientoInventario.id) })
      .from(t.movimientoInventario);
    // Lo que venció se bota antes de reponer.
    const vencidos = await db
      .select({ id: t.loteInsumo.id })
      .from(t.loteInsumo)
      .where(
        and(
          gt(t.loteInsumo.cantidadRestante, 0),
          isNull(t.loteInsumo.bajaEn),
          lt(t.loteInsumo.expiraEn, new Date(dia + 8 * HORA)),
        ),
      );
    for (const v of vencidos) {
      await darDeBajaLote(db, v.id, "vencido", admin.id);
      await db
        .update(t.loteInsumo)
        .set({ bajaEn: new Date(dia + 8 * HORA) })
        .where(eq(t.loteInsumo.id, v.id));
    }
    const stocks = await db
      .select({ id: t.insumo.id, stock: t.insumo.stockActual })
      .from(t.insumo);
    for (const s of stocks) {
      const i = inicial.get(s.id);
      if (!i || i.stock <= 0) continue;
      if (
        s.stock < i.stock &&
        s.stock < Math.max(i.minimo * 1.5, i.stock * 0.6)
      )
        await registrarIngreso(
          db,
          {
            insumoId: s.id,
            cantidad: i.stock - s.stock,
            nota: "Compra de reposición",
            // El precio cambia un poco de una compra a otra.
            costoCentavos: costoDeCompra(
              i,
              i.stock - s.stock,
              0.92 + r() * 0.16,
            ),
            entradaEn: new Date(dia + 8 * HORA),
          },
          admin.id,
        );
    }
    await db
      .update(t.movimientoInventario)
      .set({ creadoEn: new Date(dia + 8 * HORA) })
      .where(gt(t.movimientoInventario.id, ultimo ?? 0));

    // Mayra en la Caja 1 todo el día; Luis en la Caja 2 las tardes de
    // viernes a domingo.
    const turnos: {
      cajaId: number;
      usuarioId: string;
      desde: number;
      id: number;
    }[] = [];
    const abrir = async (cajaId: number, usuarioId: string, desde: number) => {
      const id = await abrirTurno(db, {
        cajaId,
        fondoCentavos: 2000,
        usuarioId,
      });
      await entrarATurno(db, { usuarioId, turnoId: id });
      await db
        .update(t.turnoCaja)
        .set({ abiertoEn: new Date(desde) })
        .where(eq(t.turnoCaja.id, id));
      await db
        .update(t.puestoCaja)
        .set({ desde: new Date(desde) })
        .where(eq(t.puestoCaja.turnoId, id));
      await db
        .update(t.cambioPuesto)
        .set({ creadoEn: new Date(desde) })
        .where(eq(t.cambioPuesto.turnoId, id));
      turnos.push({ cajaId, usuarioId, desde, id });
    };
    await abrir(cajas[0].id, mayra.id, apertura);
    const conLuis = semana === 0 || semana >= 5;
    if (conLuis)
      await abrir(cajas[1].id, luis.id, dia + 13 * HORA + 50 * MINUTO);

    // Las ventas del día, en orden de hora.
    const cuantas = Math.round((26 + r() * 10) * PESO_DIA[semana]);
    const horas = Array.from({ length: cuantas }, () => {
      const h = elegir(r, PESO_HORA);
      return (
        dia +
        h * HORA +
        Math.floor(r() * 59) * MINUTO +
        Math.floor(r() * 59) * 1000
      );
    })
      .filter(
        (ms) => ms < ahora - 5 * MINUTO && ms < dia + 19 * HORA + 45 * MINUTO,
      )
      .sort((a, b) => a - b);

    let vendidasHoy = 0;
    for (const cuando of horas) {
      const enCaja2 = conLuis && cuando >= dia + 14 * HORA && r() < 0.45;
      const turno = turnos[enCaja2 ? 1 : 0];
      const n = elegir(r, [
        [1, 55],
        [2, 30],
        [3, 15],
      ] as const);
      const lineas = Array.from({ length: n }, () => ({
        productoId: elegir(r, opcionesProducto),
        cantidad: r() < 0.2 ? 2 : 1,
      }));
      const metodo = elegir(r, [
        ["efectivo", 50],
        ["tarjeta", 35],
        ["transferencia", comprobanteUrl ? 15 : 0],
      ] as const);
      try {
        // El total se conoce al cobrar: para el efectivo se paga con
        // billete redondo grande y la caja da el vuelto.
        const res = await cobrarPedido(db, {
          pedidoRef: `demo-${dia}-${cuando}`,
          usuarioId: turno.usuarioId,
          cliente: { tipo: "consumidor_final" },
          lineas,
          turnoId: turno.id,
          pago:
            metodo === "efectivo"
              ? { metodo, recibidoCentavos: 5000 }
              : metodo === "tarjeta"
                ? { metodo, resultado: "aprobada" }
                : { metodo, comprobanteUrl: comprobanteUrl ?? "" },
        });
        if (!res.aprobado) continue;
        const fecha = new Date(cuando);
        await db
          .update(t.venta)
          .set({ creadoEn: fecha })
          .where(eq(t.venta.id, res.ventaId));
        await db
          .update(t.factura)
          .set({ emitidaEn: fecha })
          .where(eq(t.factura.id, res.facturaId));
        const pagoFecha: Partial<typeof t.pago.$inferInsert> = {
          creadoEn: fecha,
        };
        if (metodo === "efectivo") {
          const total = res.totales.totalCentavos;
          const entrega = recibido(r, total);
          pagoFecha.recibidoCentavos = entrega;
          pagoFecha.vueltoCentavos = entrega - total;
        }
        await db
          .update(t.pago)
          .set(pagoFecha)
          .where(eq(t.pago.ventaId, res.ventaId));
        await db
          .update(t.movimientoInventario)
          .set({ creadoEn: fecha })
          .where(eq(t.movimientoInventario.ventaId, res.ventaId));
        vendidasHoy++;
        resumen.ventas++;

        // De vez en cuando una se anula unos minutos después.
        if (r() < 0.025) {
          await anularVenta(
            db,
            res.ventaId,
            MOTIVOS_ANULACION[Math.floor(r() * MOTIVOS_ANULACION.length)],
            admin.id,
          );
          const despues = new Date(
            cuando + (3 + Math.floor(r() * 10)) * MINUTO,
          );
          await db
            .update(t.factura)
            .set({ anuladaEn: despues })
            .where(eq(t.factura.id, res.facturaId));
          await db
            .update(t.movimientoInventario)
            .set({ creadoEn: despues })
            .where(
              and(
                eq(t.movimientoInventario.ventaId, res.ventaId),
                sql`${t.movimientoInventario.creadoEn} > ${fecha.getTime()}`,
              ),
            );
          resumen.anuladas++;
        }
      } catch (error) {
        // Sin stock de algo: esa venta no se hace (como en la caja).
        if (!(error instanceof ErrorDeNegocio)) throw error;
      }
    }
    alAvanzar?.(
      new Date(dia - DESFASE).toISOString().slice(0, 10),
      vendidasHoy,
    );

    // Hoy las cajas siguen abiertas; los días anteriores se cierran al final.
    if (atras === 0) continue;
    for (const turno of turnos) {
      const { esperadoCentavos } = await resumenDeTurno(db, turno.id);
      const [diferencia, nota] =
        turno.cajaId === cajas[0].id
          ? (descuadre.get(atras) ?? [0, null])
          : [0, null];
      await cerrarTurno(db, {
        turnoId: turno.id,
        conteo: conteoExacto(Math.max(0, esperadoCentavos + diferencia)),
        nota,
        usuarioId: turno.usuarioId,
      });
      const cierre = new Date(
        dia + 19 * HORA + 50 * MINUTO + Math.floor(r() * 8) * MINUTO,
      );
      await db
        .update(t.turnoCaja)
        .set({ cerradoEn: cierre })
        .where(eq(t.turnoCaja.id, turno.id));
      await db
        .update(t.aviso)
        .set({ creadoEn: cierre })
        .where(eq(t.aviso.turnoId, turno.id));
      resumen.cierres++;
      if (diferencia !== 0) resumen.descuadres++;
    }

    // Mermas con su motivo y, al final de los lunes, el conteo
    // físico (lo que falta sin explicación: fugas pequeñas, más en lo
    // que se sirve a ojo).
    const [{ antes }] = await db
      .select({ antes: max(t.movimientoInventario.id) })
      .from(t.movimientoInventario);
    const mermar = async (
      nombre: string,
      cantidad: number,
      motivo: "vencido" | "danado" | "preparacion" | "cortesia" | "personal",
      nota?: string,
    ) => {
      const id = idDe.get(nombre);
      if (!id) return;
      const c = Math.min(cantidad, await stockDe(id));
      if (c > 0)
        await registrarMerma(
          db,
          { insumoId: id, cantidad: c, motivo, nota },
          mayra.id,
        );
    };
    const alguno = (l: string[]) => l[Math.floor(r() * l.length)];
    const sabor = () => alguno(SABORES_HISTORIAL);
    if (r() < 0.7)
      await mermar(
        sabor(),
        80 + Math.floor(r() * 4) * 40,
        "danado",
        "Se derritió en la vitrina",
      );
    if (r() < 0.5)
      await mermar(
        alguno(FRUTAS_HISTORIAL),
        100 + Math.floor(r() * 5) * 50,
        r() < 0.6 ? "vencido" : "danado",
      );
    if (r() < 0.35)
      await mermar(
        "Crema chantilly",
        40 + Math.floor(r() * 3) * 20,
        "preparacion",
      );
    if (r() < 0.4)
      await mermar(sabor(), 40, "cortesia", "Probadita para un cliente");
    if (r() < 0.6)
      await mermar("Café en grano", 18, "personal", "Café del personal");
    // Las mermas las anota la cajera a media tarde.
    await db
      .update(t.movimientoInventario)
      .set({
        creadoEn: new Date(dia + 16 * HORA + Math.floor(r() * 90) * MINUTO),
      })
      .where(gt(t.movimientoInventario.id, antes ?? 0));
    const [{ antesConteo }] = await db
      .select({ antesConteo: max(t.movimientoInventario.id) })
      .from(t.movimientoInventario);
    if (semana === 1) {
      for (const i of inicial.values()) {
        const fuga = FUGA[i.nombre] ?? (i.tipo === "helado" ? 0.015 : 0.006);
        const stock = await stockDe(i.id);
        const pierde = Math.round(stock * fuga * (0.6 + r() * 0.8));
        if (pierde > 0)
          await registrarAjuste(
            db,
            {
              insumoId: i.id,
              stockContado: stock - pierde,
              nota: "Conteo semanal",
            },
            admin.id,
          );
      }
    }
    await db
      .update(t.movimientoInventario)
      .set({ creadoEn: new Date(dia + 20 * HORA + 15 * MINUTO) })
      .where(gt(t.movimientoInventario.id, antesConteo ?? 0));
  }

  // Un lote de leche que quedó atrás en la bodega y ya venció, y queso
  // que vence mañana: para que el análisis los muestre.
  for (const [nombre, cantidad, entro, vence] of [
    ["Leche", 2000, 9, -2],
    ["Queso rallado", 800, 6, 1],
  ] as const) {
    const id = idDe.get(nombre);
    const i = id ? inicial.get(id) : undefined;
    if (!id || !i) continue;
    const [{ antes }] = await db
      .select({ antes: max(t.movimientoInventario.id) })
      .from(t.movimientoInventario);
    await registrarIngreso(
      db,
      {
        insumoId: id,
        cantidad,
        nota: "Compra de reposición",
        costoCentavos: costoDeCompra(i, cantidad),
        entradaEn: new Date(hoy - entro * DIA + 8 * HORA),
        expiraEn: new Date(hoy + vence * DIA + 23 * HORA),
      },
      admin.id,
    );
    await db
      .update(t.movimientoInventario)
      .set({ creadoEn: new Date(hoy - entro * DIA + 8 * HORA) })
      .where(gt(t.movimientoInventario.id, antes ?? 0));
  }

  // Administración ya revisó los descuadres viejos: lo que sobró, con
  // visto bueno; lo que faltó, sin visto bueno y descontado a quienes
  // atendieron (uno de cada tres lo pone el local). El más reciente queda
  // pendiente, con su aviso sin ver.
  if (revisar) {
    const descuadrados = await db
      .select({ id: t.turnoCaja.id, cerradoEn: t.turnoCaja.cerradoEn })
      .from(t.turnoCaja)
      .where(
        and(
          eq(t.turnoCaja.estado, "cerrado"),
          sql`${t.turnoCaja.contadoCentavos} <> ${t.turnoCaja.esperadoCentavos}`,
        ),
      )
      .orderBy(sql`${t.turnoCaja.cerradoEn} desc`);
    for (const [i, d] of descuadrados.slice(1).entries()) {
      const rt = await resumenDeTurno(db, d.id);
      const faltante = -(rt.diferenciaCentavos ?? 0);
      const reparto = faltante > 0 ? repartir(faltante, rt.cajeros) : [];
      await revisarDescuadre(db, {
        turnoId: d.id,
        decision:
          faltante <= 0
            ? "visto_bueno"
            : i % 3 === 2 || reparto.length === 0
              ? "local"
              : "descontar",
        descuentos: reparto,
        adminId: admin.id,
      });
      const revisado = new Date((d.cerradoEn?.getTime() ?? hoy) + 14 * HORA);
      await db
        .update(t.turnoCaja)
        .set({ revisadoEn: revisado })
        .where(eq(t.turnoCaja.id, d.id));
      await db
        .update(t.descuentoCaja)
        .set({ creadoEn: revisado })
        .where(eq(t.descuentoCaja.turnoId, d.id));
      await db
        .update(t.aviso)
        .set({ vistoEn: revisado })
        .where(eq(t.aviso.turnoId, d.id));
    }
  }

  return resumen;
}
