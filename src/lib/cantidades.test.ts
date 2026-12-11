import { describe, expect, it } from "vitest";
import { formatearCantidad } from "./cantidades";

describe("formatearCantidad", () => {
  it.each([
    [800, "g", "800 g"],
    [1000, "g", "1 kg"],
    [12500, "g", "12,5 kg"],
    [250, "ml", "250 ml"],
    [1500, "ml", "1,5 L"],
    [1, "unidad", "1 unidad"],
    [36, "unidad", "36 unidades"],
    [0, "g", "0 g"],
    [-300, "g", "−300 g"],
    [-2500, "ml", "−2,5 L"],
  ] as const)("%i %s → %s", (cantidad, unidad, esperado) => {
    expect(formatearCantidad(cantidad, unidad).replace(/ /g, " ")).toBe(
      esperado,
    );
  });
});
