import { describe, expect, it } from "vitest";
import { CATEGORIAS, INSUMOS } from "./datos";
import { fotoLibre } from "./fotos-libres";

describe("fotos libres", () => {
  it("un sabor usa la foto de su fruta", () => {
    expect(fotoLibre("Helado de mora")).toBe("mora");
    expect(fotoLibre("Bola de tomate de árbol")).toBe("tomate-de-arbol");
    expect(fotoLibre("Mora")).toBe("mora");
    expect(fotoLibre("Algo que no existe")).toBeNull();
  });

  it("todo insumo y producto del seed tiene foto propia o libre", () => {
    const sinFoto = [
      ...INSUMOS.filter((i) => !i.elemento).map((i) => i.nombre),
      ...CATEGORIAS.flatMap((c) => c.productos)
        .filter((p) => !p.medio)
        .map((p) => p.nombre),
    ].filter((n) => !fotoLibre(n));
    expect(sinFoto).toEqual([]);
  });
});
