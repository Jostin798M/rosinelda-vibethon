import { describe, expect, it } from "vitest";
import { CATEGORIAS, INSUMOS } from "./datos";
import { fotoLibre } from "./fotos-libres";

describe("fotos libres", () => {
  it("el insumo usa la foto de su fruta y la bola, una bola de helado", () => {
    expect(fotoLibre("Helado de mora")).toBe("mora");
    expect(fotoLibre("Bola de tomate de árbol")).toBe("bola-tomate-de-arbol");
    expect(fotoLibre("Bola de café")).toBe("bola-cafe");
    expect(fotoLibre("Bola de ron pasas")).toBe("bola-ron-pasas");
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
