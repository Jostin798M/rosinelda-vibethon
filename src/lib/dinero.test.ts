import { describe, expect, it } from "vitest";
import {
  aCentavos,
  calcularTotales,
  calcularVuelto,
  dividirRedondeando,
  ErrorDinero,
  formatearDolares,
  formatearPorcentaje,
  porcentajeABp,
  porcentajeDe,
} from "./dinero";

const IVA = 1500;

describe("dividirRedondeando", () => {
  it("redondea la mitad hacia arriba", () => {
    expect(dividirRedondeando(5, 10)).toBe(1); // 0,5 → 1
    expect(dividirRedondeando(4, 10)).toBe(0); // 0,4 → 0
    expect(dividirRedondeando(15, 10)).toBe(2); // 1,5 → 2
    expect(dividirRedondeando(25, 10)).toBe(3); // 2,5 → 3 (no redondeo bancario)
  });

  it("rechaza divisores inválidos y montos negativos", () => {
    expect(() => dividirRedondeando(1, 0)).toThrow(ErrorDinero);
    expect(() => dividirRedondeando(-1, 10)).toThrow(ErrorDinero);
    expect(() => dividirRedondeando(1.5, 10)).toThrow(ErrorDinero);
  });
});

describe("porcentajeDe", () => {
  it("calcula el 15 % de IVA al centavo", () => {
    expect(porcentajeDe(1000, IVA)).toBe(150);
    expect(porcentajeDe(350, IVA)).toBe(53); // 52,5 → 53
    expect(porcentajeDe(330, IVA)).toBe(50); // 49,5 → 50
    expect(porcentajeDe(1, IVA)).toBe(0); // 0,15 → 0
    expect(porcentajeDe(4, IVA)).toBe(1); // 0,6 → 1
  });
});

describe("calcularTotales", () => {
  it("suma líneas y aplica IVA", () => {
    const t = calcularTotales(
      [
        { precioUnitarioCentavos: 450, cantidad: 2 }, // 2 copas de 4,50
        { precioUnitarioCentavos: 125, cantidad: 3 }, // 3 conos de 1,25
      ],
      IVA,
    );
    expect(t).toEqual({
      subtotalCentavos: 1275,
      descuentoCentavos: 0,
      baseImponibleCentavos: 1275,
      ivaBp: IVA,
      ivaCentavos: 191, // 191,25
      totalCentavos: 1466,
    });
  });

  it("el IVA se calcula después del descuento", () => {
    const t = calcularTotales(
      [{ precioUnitarioCentavos: 1000, cantidad: 1 }],
      IVA,
      {
        tipo: "porcentaje",
        bp: 1000,
      },
    );
    expect(t.descuentoCentavos).toBe(100);
    expect(t.baseImponibleCentavos).toBe(900);
    expect(t.ivaCentavos).toBe(135);
    expect(t.totalCentavos).toBe(1035);
  });

  it("redondea el descuento en porcentaje al centavo", () => {
    // 3,33 con 10 % = 0,333 → 0,33
    const t = calcularTotales(
      [{ precioUnitarioCentavos: 333, cantidad: 1 }],
      IVA,
      {
        tipo: "porcentaje",
        bp: 1000,
      },
    );
    expect(t.descuentoCentavos).toBe(33);
    expect(t.totalCentavos).toBe(t.baseImponibleCentavos + t.ivaCentavos);
  });

  it("acepta descuento por monto fijo", () => {
    const t = calcularTotales(
      [{ precioUnitarioCentavos: 500, cantidad: 2 }],
      IVA,
      {
        tipo: "monto",
        centavos: 250,
      },
    );
    expect(t.baseImponibleCentavos).toBe(750);
    expect(t.ivaCentavos).toBe(113); // 112,5 → 113
    expect(t.totalCentavos).toBe(863);
  });

  it("un descuento del 100 % deja todo en cero", () => {
    const t = calcularTotales(
      [{ precioUnitarioCentavos: 500, cantidad: 1 }],
      IVA,
      {
        tipo: "porcentaje",
        bp: 10_000,
      },
    );
    expect(t.totalCentavos).toBe(0);
  });

  it("rechaza descuentos imposibles", () => {
    const lineas = [{ precioUnitarioCentavos: 500, cantidad: 1 }];
    expect(() =>
      calcularTotales(lineas, IVA, { tipo: "monto", centavos: 501 }),
    ).toThrow(/mayor que el subtotal/);
    expect(() =>
      calcularTotales(lineas, IVA, { tipo: "porcentaje", bp: 10_001 }),
    ).toThrow(/100 %/);
    expect(() =>
      calcularTotales(lineas, IVA, { tipo: "monto", centavos: -1 }),
    ).toThrow(ErrorDinero);
  });

  it("rechaza cantidades y precios inválidos", () => {
    expect(() =>
      calcularTotales([{ precioUnitarioCentavos: 100, cantidad: 0 }], IVA),
    ).toThrow();
    expect(() =>
      calcularTotales([{ precioUnitarioCentavos: 100, cantidad: 1.5 }], IVA),
    ).toThrow();
    expect(() =>
      calcularTotales([{ precioUnitarioCentavos: -100, cantidad: 1 }], IVA),
    ).toThrow();
    expect(() =>
      calcularTotales([{ precioUnitarioCentavos: 3.5, cantidad: 1 }], IVA),
    ).toThrow();
  });

  it("funciona con IVA 0 % y con otra tarifa configurada", () => {
    const lineas = [{ precioUnitarioCentavos: 1000, cantidad: 1 }];
    expect(calcularTotales(lineas, 0).totalCentavos).toBe(1000);
    expect(calcularTotales(lineas, 1200).totalCentavos).toBe(1120);
  });

  it("un pedido vacío da cero", () => {
    expect(calcularTotales([], IVA).totalCentavos).toBe(0);
  });

  it("el total siempre cuadra (10 000 pedidos aleatorios)", () => {
    let semilla = 42;
    const azar = (max: number) => {
      semilla = (semilla * 1_103_515_245 + 12_345) % 2 ** 31;
      return semilla % max;
    };
    for (let i = 0; i < 10_000; i++) {
      const lineas = Array.from({ length: 1 + azar(8) }, () => ({
        precioUnitarioCentavos: azar(2000),
        cantidad: 1 + azar(10),
      }));
      const subtotal = lineas.reduce(
        (s, l) => s + l.precioUnitarioCentavos * l.cantidad,
        0,
      );
      const t = calcularTotales(lineas, IVA, {
        tipo: "porcentaje",
        bp: azar(10_001),
      });
      expect(t.subtotalCentavos).toBe(subtotal);
      expect(t.totalCentavos).toBe(
        t.subtotalCentavos - t.descuentoCentavos + t.ivaCentavos,
      );
      expect(t.descuentoCentavos).toBeLessThanOrEqual(t.subtotalCentavos);
      expect(Number.isInteger(t.ivaCentavos)).toBe(true);
      // El IVA nunca se aleja más de medio centavo del valor exacto.
      expect(
        Math.abs(t.ivaCentavos - (t.baseImponibleCentavos * IVA) / 10_000),
      ).toBeLessThanOrEqual(0.5);
    }
  });
});

describe("calcularVuelto", () => {
  it("devuelve la diferencia", () => {
    expect(calcularVuelto(1466, 2000)).toBe(534);
    expect(calcularVuelto(1466, 1466)).toBe(0);
  });

  it("no permite cobrar de menos", () => {
    expect(() => calcularVuelto(1466, 1000)).toThrow(/Faltan/);
  });
});

describe("aCentavos", () => {
  it("convierte lo que escribe una persona", () => {
    expect(aCentavos("3,50")).toBe(350);
    expect(aCentavos("3.50")).toBe(350);
    expect(aCentavos("3.5")).toBe(350);
    expect(aCentavos("3")).toBe(300);
    expect(aCentavos("$ 12,05")).toBe(1205);
    expect(aCentavos(" 0,01 ")).toBe(1);
    expect(aCentavos("0.29")).toBe(29); // 0.29 * 100 = 28.999… con decimales
  });

  it("rechaza textos que no son montos", () => {
    for (const malo of ["", "abc", "3,505", "-3", "3,", "1.000,00", "1e3"]) {
      expect(() => aCentavos(malo)).toThrow(ErrorDinero);
    }
  });
});

describe("formatos", () => {
  it("muestra dólares con el formato de Ecuador", () => {
    expect(formatearDolares(350)).toMatch(/3,50/);
    expect(formatearDolares(0)).toMatch(/0,00/);
    expect(formatearDolares(123456)).toMatch(/1\.?234,56/);
  });

  it("muestra porcentajes", () => {
    expect(formatearPorcentaje(1500)).toBe("15 %");
    expect(formatearPorcentaje(1250)).toBe("12,5 %");
  });

  it("convierte porcentajes escritos a puntos básicos", () => {
    expect(porcentajeABp("15")).toBe(1500);
    expect(porcentajeABp("12,5 %")).toBe(1250);
    expect(() => porcentajeABp("101")).toThrow();
    expect(() => porcentajeABp("diez")).toThrow();
  });
});
