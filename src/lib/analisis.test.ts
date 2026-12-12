import { describe, expect, it } from "vitest";
import {
  cuantil,
  desviacion,
  matrizDeMenu,
  pronosticar,
  riesgoDeVencimiento,
  sugerirCompra,
  sumarDias,
} from "./analisis";

describe("análisis", () => {
  it("estadísticas básicas", () => {
    expect(desviacion([2, 4, 4, 4, 5, 5, 7, 9])).toBeCloseTo(2.138, 3);
    expect(cuantil([1, 2, 3, 4, 5], 0.5)).toBe(3);
    expect(cuantil([1, 2, 3, 4, 5], 0.1)).toBeCloseTo(1.4);
    expect(sumarDias("2026-12-31", 1)).toBe("2027-01-01");
  });

  it("punto de reorden con stock de seguridad y pedido con tope", () => {
    // 100 g/día, σ 20, entrega en 4 días: SS = 1,65·20·2 = 66; ROP = 466.
    const c = sugerirCompra({
      stock: 400,
      consumoDiario: 100,
      desviacionDiaria: 20,
      diasEntrega: 4,
      capacidad: null,
      vidaUtilDias: null,
    });
    expect(c.seguridad).toBe(66);
    expect(c.reorden).toBe(466);
    expect(c.urgencia).toBe("ya");
    // Llena para 4 + 7 días: 1100 + 66 − 400.
    expect(c.cantidad).toBe(766);

    // Con bodega chica o fruta que dura poco, se pide menos.
    expect(
      sugerirCompra({
        stock: 400,
        consumoDiario: 100,
        desviacionDiaria: 20,
        diasEntrega: 4,
        capacidad: 900,
        vidaUtilDias: null,
      }).cantidad,
    ).toBe(500);
    expect(
      sugerirCompra({
        stock: 400,
        consumoDiario: 100,
        desviacionDiaria: 20,
        diasEntrega: 4,
        capacidad: null,
        vidaUtilDias: 5,
      }).cantidad,
    ).toBe(166);

    // Con stock de sobra, nada que pedir.
    expect(
      sugerirCompra({
        stock: 5000,
        consumoDiario: 100,
        desviacionDiaria: 20,
        diasEntrega: 4,
        capacidad: null,
        vidaUtilDias: null,
      }).urgencia,
    ).toBeNull();
  });

  it("lo que se va a botar por vencimiento, usando primero lo que vence antes", () => {
    const ahora = Date.UTC(2026, 11, 12);
    const en = (d: number) => new Date(ahora + d * 86_400_000);
    const r = riesgoDeVencimiento(
      [
        { cantidadRestante: 50, expiraEn: en(-1) },
        { cantidadRestante: 300, expiraEn: en(2) },
        { cantidadRestante: 300, expiraEn: en(4) },
        { cantidadRestante: 100, expiraEn: null },
      ],
      100,
      ahora,
    );
    // El vencido se bota entero (y no se usa). En 2 días se usan 200 de
    // 300 → 100. El tercero espera esos 300: en 4 días se usan 400 en
    // total, o sea 100 de este → 200. El que no vence, nada.
    expect(r.map((l) => [l.seBota, l.vencido])).toEqual([
      [50, true],
      [100, false],
      [200, false],
      [0, false],
    ]);
  });

  it("pronóstico por día de la semana con banda", () => {
    // Dos semanas: los sábados se vende el doble.
    const serie = Array.from({ length: 14 }, (_, i) => {
      const dia = sumarDias("2026-11-28", i); // sábado
      return { dia, valor: i % 7 === 0 ? 200 + i : 100 + (i % 3) };
    });
    const p = pronosticar(serie, 7);
    expect(p.dias).toHaveLength(7);
    expect(p.dias[0].dia).toBe("2026-12-12");
    expect(p.dias[0].p50).toBe(204); // promedio de los dos sábados
    expect(p.dias[1].p50).toBeLessThan(110);
    for (const d of p.dias) {
      expect(d.p10).toBeLessThanOrEqual(d.p50);
      expect(d.p90).toBeGreaterThanOrEqual(d.p50);
    }
    expect(p.wape).toBeGreaterThan(0);
    expect(p.wape).toBeLessThan(0.05);
  });

  it("matriz de menú de Kasavana y Smith", () => {
    const m = matrizDeMenu([
      { id: "a", vendidos: 50, margen: 300 },
      { id: "b", vendidos: 40, margen: 100 },
      { id: "c", vendidos: 5, margen: 400 },
      { id: "d", vendidos: 5, margen: 50 },
    ]);
    // Umbral: 0,7 × 1/4 = 17,5 %. Margen ponderado: (15000+4000+2000+250)/100.
    expect(m.margenPromedio).toBeCloseTo(212.5);
    expect(m.items.map((i) => i.clase)).toEqual([
      "estrella",
      "popular",
      "rentable",
      "revisar",
    ]);
  });
});
