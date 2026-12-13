import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  claveDeDia,
  insumosBajos,
  masVendidos,
  nombreDeSabor,
  rangoDePeriodo,
  saboresMasVendidos,
  totalesDeVentas,
  variacion,
  ventasPorCajero,
  ventasPorDia,
  ventasPorHora,
} from "./resumen";
import { anularVenta, cobrarPedido } from "./ventas";

let db: Db;
let cerrar: () => void;
let cajero: string;
let admin: string;
let copa: number;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  const usuarios = await db.select().from(t.usuario);
  cajero = usuarios.find((u) => u.role === "cajero")?.id ?? "";
  admin = usuarios.find((u) => u.role === "admin")?.id ?? "";
  copa =
    (
      await db.query.producto.findFirst({
        where: eq(t.producto.slug, "copa-tropical"),
      })
    )?.id ?? 0;
});
afterAll(() => cerrar());

async function vender(
  usuarioId: string,
  cantidad: number,
  pago:
    | { metodo: "efectivo"; recibidoCentavos: number }
    | { metodo: "tarjeta"; resultado: "aprobada" },
) {
  const r = await cobrarPedido(db, {
    pedidoRef: crypto.randomUUID(),
    usuarioId,
    cliente: { tipo: "consumidor_final" },
    lineas: [{ productoId: copa, cantidad }],
    pago,
  });
  if (!r.aprobado) throw new Error(r.motivo);
  return r;
}

describe("rangos de periodo (hora de Ecuador)", () => {
  // Viernes 11 de diciembre de 2026, 15:30 en Ecuador = 20:30 UTC.
  const ahora = Date.UTC(2026, 11, 11, 20, 30);

  it("hoy: desde la medianoche de Ecuador hasta ahora; compara con el viernes pasado a la misma hora", () => {
    const r = rangoDePeriodo("hoy", ahora);
    expect(r.actual.desde.toISOString()).toBe("2026-12-11T05:00:00.000Z");
    expect(r.actual.hasta.getTime()).toBe(ahora);
    expect(r.anterior.desde.toISOString()).toBe("2026-12-04T05:00:00.000Z");
    expect(r.anterior.hasta.toISOString()).toBe("2026-12-04T20:30:00.000Z");
    expect(r.dias).toBe(1);
  });

  it("ayer y 7 días", () => {
    const ayer = rangoDePeriodo("ayer", ahora);
    expect(claveDeDia(ayer.actual.desde.getTime())).toBe("2026-12-10");
    expect(ayer.dias).toBe(1);
    const semana = rangoDePeriodo("semana", ahora);
    expect(claveDeDia(semana.actual.desde.getTime())).toBe("2026-12-05");
    expect(semana.dias).toBe(7);
    expect(claveDeDia(semana.anterior.desde.getTime())).toBe("2026-11-28");
  });

  it("este mes: desde el día 1; compara con los mismos días del mes pasado", () => {
    const r = rangoDePeriodo("mes", ahora);
    expect(r.actual.desde.toISOString()).toBe("2026-12-01T05:00:00.000Z");
    expect(r.anterior.desde.toISOString()).toBe("2026-11-01T05:00:00.000Z");
    expect(r.anterior.hasta.toISOString()).toBe("2026-11-11T20:30:00.000Z");
    expect(r.dias).toBe(11);
  });

  it("variación: null si antes no hubo ventas", () => {
    expect(variacion(150, 100)).toBe(50);
    expect(variacion(50, 100)).toBe(-50);
    expect(variacion(10, 0)).toBeNull();
  });
});

describe("las cifras coinciden con las ventas registradas", () => {
  it("total, forma de pago, por hora, por día, más vendidos y por cajero suman lo mismo", async () => {
    const a = await vender(cajero, 2, {
      metodo: "efectivo",
      recibidoCentavos: 5000,
    });
    const b = await vender(cajero, 1, {
      metodo: "tarjeta",
      resultado: "aprobada",
    });
    const c = await vender(admin, 3, {
      metodo: "efectivo",
      recibidoCentavos: 5000,
    });
    // Una anulada: no cuenta en lo vendido, sale aparte.
    const d = await vender(cajero, 1, {
      metodo: "efectivo",
      recibidoCentavos: 1000,
    });
    await anularVenta(db, d.ventaId, "Prueba de anulación", admin);

    const { actual } = rangoDePeriodo("hoy", Date.now() + 1000);
    const tot = await totalesDeVentas(db, actual);
    const esperado =
      a.totales.totalCentavos +
      b.totales.totalCentavos +
      c.totales.totalCentavos;

    // Lo mismo, contado directo de la tabla de ventas.
    const filas = await db.select().from(t.venta);
    const directo = filas
      .filter((v) => v.estado === "completada")
      .reduce((s, v) => s + v.totalCentavos, 0);
    expect(tot.totalCentavos).toBe(directo);
    expect(tot.totalCentavos).toBe(esperado);
    expect(tot.ventas).toBe(3);
    expect(tot.ticketPromedioCentavos).toBe(Math.round(esperado / 3));
    expect(tot.anuladas).toEqual({
      ventas: 1,
      totalCentavos: d.totales.totalCentavos,
    });

    const porMetodo = Object.fromEntries(
      tot.porMetodo.map((m) => [m.metodo, m.totalCentavos]),
    );
    expect(porMetodo).toEqual({
      efectivo: a.totales.totalCentavos + c.totales.totalCentavos,
      tarjeta: b.totales.totalCentavos,
      transferencia: 0,
    });

    const suma = (xs: { totalCentavos: number }[]) =>
      xs.reduce((s, x) => s + x.totalCentavos, 0);
    expect(suma(await ventasPorHora(db, actual))).toBe(esperado);
    expect(suma(await ventasPorDia(db, actual))).toBe(esperado);
    expect(suma(await ventasPorCajero(db, actual))).toBe(esperado);

    const top = await masVendidos(db, actual);
    expect(top[0]).toMatchObject({ nombre: "Copa Tropical", unidades: 6 });

    // El cajero ve solo lo suyo.
    const suyo = await totalesDeVentas(db, actual, cajero);
    expect(suyo.totalCentavos).toBe(
      a.totales.totalCentavos + b.totales.totalCentavos,
    );
    expect(suyo.anuladas.ventas).toBe(1);
  });

  it("insumos bajos: en o bajo el mínimo, el más urgente primero", async () => {
    const { insumos } = await insumosBajos(db, 50);
    for (const i of insumos) expect(i.stock).toBeLessThanOrEqual(i.minimo);
    const proporciones = insumos.map((i) => i.stock / i.minimo);
    expect([...proporciones].sort((x, y) => x - y)).toEqual(proporciones);
  });
});

describe("sabores más pedidos (helado del día)", () => {
  it("cuenta el helado que sacan las copas y no las ventas anuladas", async () => {
    const r = {
      desde: new Date(Date.now() - 60_000),
      hasta: new Date(Date.now() + 60_000),
    };
    const antes = await saboresMasVendidos(db, r);
    const v = await cobrarPedido(db, {
      pedidoRef: crypto.randomUUID(),
      usuarioId: cajero,
      cliente: { tipo: "consumidor_final" },
      lineas: [{ productoId: copa, cantidad: 2 }],
      pago: { metodo: "efectivo", recibidoCentavos: 5000 },
    });
    if (!v.aprobado) throw new Error(v.motivo);
    const despues = await saboresMasVendidos(db, r);
    const gramos = (xs: typeof despues) => xs.reduce((a, x) => a + x.gramos, 0);
    expect(gramos(despues)).toBeGreaterThan(gramos(antes));
    expect(despues[0].gramos).toBeGreaterThanOrEqual(
      despues.at(-1)?.gramos ?? 0,
    );

    await anularVenta(db, v.ventaId, "Prueba de sabores", cajero);
    expect(gramos(await saboresMasVendidos(db, r))).toBe(gramos(antes));
  });

  it("nombre del sabor sin el prefijo", () => {
    expect(nombreDeSabor("Helado de mora")).toBe("Mora");
    expect(nombreDeSabor("Bola de tomate de árbol")).toBe("Tomate de árbol");
  });
});
