import { describe, expect, it } from "vitest";
import {
  ingredientesQueFaltan,
  repartirUnidades,
  textoDeFaltantes,
  textoDeGrupo,
} from "./faltantes";

const receta = [
  { insumoId: 1, nombre: "Barquillos", cantidad: 1, stock: 14 },
  { insumoId: 2, nombre: "Banano", cantidad: 1, stock: 15 },
  { insumoId: 3, nombre: "Helado de vainilla", cantidad: 80, stock: 100_000 },
];

describe("repartir unidades cuando no alcanza", () => {
  it("30 copas: 14 completas, 1 sin barquillos y 15 sin barquillos ni banano", () => {
    const { grupos, vacias } = repartirUnidades(receta, 30, new Map());
    expect(grupos.map(textoDeGrupo)).toEqual([
      "14 completas",
      "1 sin barquillos",
      "15 sin barquillos ni banano",
    ]);
    expect(vacias).toBe(0);
    expect(textoDeFaltantes(grupos)).toBe(
      "1 sin barquillos, 15 sin barquillos ni banano",
    );
    expect(ingredientesQueFaltan(grupos)).toEqual(["Barquillos", "Banano"]);
  });

  it("varias líneas se reparten el mismo stock en orden", () => {
    const restante = new Map<number, number>();
    repartirUnidades(receta, 10, restante);
    const { grupos } = repartirUnidades(receta, 6, restante);
    expect(grupos.map(textoDeGrupo)).toEqual([
      "4 completas",
      "1 sin barquillos",
      "1 sin barquillos ni banano",
    ]);
  });

  it("cuenta las que no llevarían ningún ingrediente", () => {
    const { vacias } = repartirUnidades(
      [{ insumoId: 9, nombre: "Agua", cantidad: 1, stock: 2 }],
      5,
      new Map(),
    );
    expect(vacias).toBe(3);
  });

  it("sin un ingrediente básico no se vende, aunque haya lo demás", () => {
    const copa = [
      { insumoId: 1, nombre: "Conos", cantidad: 1, stock: 50 },
      { insumoId: 2, nombre: "Grageas", cantidad: 5, stock: 500 },
      {
        insumoId: 3,
        nombre: "Helado de fresa",
        cantidad: 80,
        stock: 160,
        basico: true,
      },
    ];
    const restante = new Map<number, number>();
    const { grupos, vacias } = repartirUnidades(copa, 3, restante);
    expect(grupos.map(textoDeGrupo)).toEqual(["2 completas"]);
    expect(vacias).toBe(1);
    // La que no se vende no gasta conos ni grageas.
    expect(restante.get(1)).toBe(48);
  });
});
