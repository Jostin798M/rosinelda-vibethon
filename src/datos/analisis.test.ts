import { and, eq, gte, inArray, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { cargarHistorial } from "@/db/semilla/historial";
import { type AnalisisDelNegocio, analisisDelNegocio } from "./analisis";

let db: Db;
let cerrar: () => void;
let a: AnalisisDelNegocio;
// Sábado 12 de diciembre de 2026, 17:00 en Ecuador.
const ahora = Date.UTC(2026, 11, 12, 22, 0);

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  await cargarHistorial(db, { dias: 7, ahora });
  a = await analisisDelNegocio(db, { ahora, dias: 28 });
}, 120_000);
afterAll(() => cerrar());

describe("análisis del negocio", () => {
  it("el consumo teórico es lo que salió por ventas menos lo devuelto", async () => {
    const [{ neto }] = await db
      .select({ neto: sql<number>`-sum(${t.movimientoInventario.cantidad})` })
      .from(t.movimientoInventario)
      .where(
        and(
          inArray(t.movimientoInventario.tipo, ["venta", "anulacion"]),
          gte(t.movimientoInventario.creadoEn, a.periodo.desde),
        ),
      );
    expect(a.fugas.reduce((s, f) => s + f.teorico, 0)).toBe(Number(neto));
    for (const f of a.fugas)
      expect(f.real).toBe(f.teorico + f.merma + f.sinExplicar);
  });

  it("las mermas por motivo suman el total y se comparan con lo comprado", () => {
    const r = a.resumen;
    expect(r.porMotivo.reduce((s, m) => s + m.centavos, 0)).toBe(
      r.mermaCentavos,
    );
    expect(r.mermaCentavos).toBeGreaterThan(0);
    expect(r.comprasCentavos).toBeGreaterThan(0);
    expect(r.mermaPorcentaje).toBeCloseTo(r.mermaCentavos / r.comprasCentavos);
    expect(r.porMotivo.map((m) => m.motivo)).not.toContain("conteo");
  });

  it("sugiere comprar lo que está por acabarse, con su costo", async () => {
    expect(a.comprar.length).toBeGreaterThan(0);
    for (const c of a.comprar) {
      expect(c.cantidad).toBeGreaterThan(0);
      expect(c.stock).toBeLessThanOrEqual(c.reorden + c.consumoDiario * 2);
    }
    const barquillos = await db.query.insumo.findFirst({
      where: eq(t.insumo.nombre, "Barquillos"),
    });
    expect(a.comprar.some((c) => c.id === barquillos?.id)).toBe(true);
  });

  it("encuentra el lote de leche vencido que quedó en bodega", () => {
    const leche = a.vencidoEnBodega.find((v) => v.nombre === "Leche");
    expect(leche?.seBota).toBe(2000);
    expect(leche?.centavos).toBeGreaterThan(0);
    expect(a.porVencer.every((v) => !v.vencido && v.seBota > 0)).toBe(true);
  });

  it("pronostica dos semanas con banda y cuadra cajas por persona", () => {
    expect(a.pronostico.dias).toHaveLength(14);
    expect(a.pronostico.dias[0].dia).toBe("2026-12-12");
    for (const d of a.pronostico.dias) {
      expect(d.p10).toBeLessThanOrEqual(d.p50);
      expect(d.p50).toBeLessThanOrEqual(d.p90);
    }
    const mayra = a.personas.find((p) => p.nombre.startsWith("Mayra"));
    expect(mayra?.turnos).toBeGreaterThan(0);
    expect(mayra?.faltanteCentavos).toBe(250);
    expect(mayra?.mermaCentavos).toBeGreaterThan(0);
  });

  it("calcula costo y margen de cada producto con receta", () => {
    expect(a.menu.items.length).toBeGreaterThan(20);
    const copa = a.menu.items.find((p) => p.nombre === "Copa Rosinelda");
    expect(copa?.costoCentavos).toBeGreaterThan(0);
    expect(copa?.costoPorcentaje).toBeGreaterThan(0.1);
    expect(copa?.costoPorcentaje).toBeLessThan(0.6);
    expect(new Set(a.menu.items.map((p) => p.clase)).size).toBeGreaterThan(2);
  });
});
