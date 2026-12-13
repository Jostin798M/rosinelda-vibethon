import { describe, expect, it } from "vitest";
import {
  estadoDe,
  estimar,
  restante,
  segundosDeLinea,
  trabajoDeOrden,
} from "./preparacion";

describe("tiempo estimado", () => {
  it("el plato más largo completo y la mitad de los demás", () => {
    expect(trabajoDeOrden([240, 120, 60])).toBe(240 + 90);
    expect(trabajoDeOrden([])).toBe(0);
  });

  it("los repetidos de un producto cuentan a la mitad", () => {
    expect(segundosDeLinea(120, 3)).toBe(240);
  });

  it("la cola se reparte entre quienes preparan y se redondea", () => {
    expect(estimar(240, 600)).toBe(540);
    expect(estimar(10, 0)).toBe(90);
  });

  it("lo que falta nunca es negativo", () => {
    expect(restante(0, 60, 90_000)).toBe(0);
  });

  it("cambia de estado con el avance", () => {
    expect(estadoDe(0, 100, 50_000, null)).toBe("a-tiempo");
    expect(estadoDe(0, 100, 70_000, null)).toBe("casi-listo");
    expect(estadoDe(0, 100, 100_000, null)).toBe("atrasado");
    expect(estadoDe(0, 100, 5_000, 4_000)).toBe("listo");
  });
});
