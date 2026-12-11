import { describe, expect, it } from "vitest";
import { cuadreDe, limpiarConteo, totalDelConteo } from "./cajas";

describe("conteo de caja", () => {
  it("suma billetes y monedas", () => {
    expect(totalDelConteo({ b20: 2, b1: 3, m100: 1, m25: 3, m1: 4 })).toBe(
      4000 + 300 + 100 + 75 + 4,
    );
  });
  it("descarta claves desconocidas y ceros", () => {
    expect(limpiarConteo({ b20: "2", m5: 0, raro: 9 })).toEqual({ b20: 2 });
  });
  it("rechaza cantidades negativas o con decimales", () => {
    expect(() => limpiarConteo({ b5: -1 })).toThrow(RangeError);
    expect(() => limpiarConteo({ m10: 1.5 })).toThrow(RangeError);
  });
  it("dice si sobra o falta", () => {
    expect(cuadreDe(0)).toBe("cuadra");
    expect(cuadreDe(25)).toBe("sobra");
    expect(cuadreDe(-100)).toBe("falta");
  });
});
