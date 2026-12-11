import { describe, expect, it } from "vitest";
import { aSlug, slugLibre } from "./texto";

describe("aSlug", () => {
  it.each([
    ["Copa Rosinelda", "copa-rosinelda"],
    ["Café con leche (grande)", "cafe-con-leche-grande"],
    ["Piña colada", "pina-colada"],
    ["  Helado de GUANÁBANA  ", "helado-de-guanabana"],
    ["Fresas con crema — 2x1!", "fresas-con-crema-2x1"],
    ["Ñ ü ç", "n-u-c"],
    ["¿?¡!", ""],
  ])("«%s» → «%s»", (entrada, esperado) => {
    expect(aSlug(entrada)).toBe(esperado);
  });

  it("no termina en guion aunque corte el texto", () => {
    const largo = `${"a".repeat(79)} b`;
    expect(aSlug(largo).endsWith("-")).toBe(false);
    expect(aSlug(largo).length).toBeLessThanOrEqual(80);
  });
});

describe("slugLibre", () => {
  it("numera si ya existe", () => {
    expect(slugLibre("Copa", new Set())).toBe("copa");
    expect(slugLibre("Copa", new Set(["copa"]))).toBe("copa-2");
    expect(slugLibre("Copa", new Set(["copa", "copa-2"]))).toBe("copa-3");
  });
  it("da un slug aunque el nombre no tenga letras", () => {
    expect(slugLibre("¿?", new Set())).toBe("item");
  });
});
