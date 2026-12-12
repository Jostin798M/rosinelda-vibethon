import { describe, expect, it } from "vitest";
import { aBase } from "./campo-cantidad";

describe("cantidades en litros o kilos", () => {
  it("convierte lo escrito a la unidad base", () => {
    expect(aBase("2,5", true)).toBe(2500);
    expect(aBase("2.5", true)).toBe(2500);
    expect(aBase("1.250,5", true)).toBe(1_250_500);
    expect(aBase("0,125", true)).toBe(125);
    expect(aBase("3", true)).toBe(3000);
    expect(aBase("2500", false)).toBe(2500);
    expect(aBase("2.500", false)).toBe(2500);
  });

  it("no inventa números con lo que no se entiende", () => {
    expect(aBase("", true)).toBeNull();
    expect(aBase("dos", true)).toBeNull();
    expect(aBase("2,5", false)).toBeNull();
    expect(aBase("-1", false)).toBeNull();
  });
});
