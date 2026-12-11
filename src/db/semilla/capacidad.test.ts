import { describe, expect, it } from "vitest";
import { capacidadSugerida } from "./cargar";

describe("capacidadSugerida", () => {
  it.each([
    [600, 800, 3500], // 4 × mínimo = 3200 → múltiplo de 500
    [4000, 1000, 5000], // 1,25 × stock
    [40, 50, 200],
    [300, 80, 400],
    [0, 0, 50],
  ])("stock %i, mínimo %i → %i", (stock, minimo, esperado) => {
    const c = capacidadSugerida(stock, minimo);
    expect(c).toBe(esperado);
    expect(c).toBeGreaterThanOrEqual(minimo);
    expect(c).toBeGreaterThanOrEqual(stock);
  });
});
