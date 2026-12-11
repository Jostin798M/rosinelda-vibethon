import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@vercel/blob", () => ({ put: vi.fn(), del: vi.fn() }));

const { borrarImagen, esSubida, imagenDelFormulario, validarImagen } =
  await import("./medios");
const { del } = await import("@vercel/blob");

const archivo = (tipo: string, bytes: number) =>
  new File([new Uint8Array(bytes)], "foto", { type: tipo });

describe("fotos subidas", () => {
  it("acepta JPG, PNG, WebP y AVIF de hasta 3 MB", () => {
    for (const t of ["image/jpeg", "image/png", "image/webp", "image/avif"]) {
      expect(() => validarImagen(archivo(t, 1000))).not.toThrow();
    }
  });

  it("rechaza otros formatos y archivos pesados", () => {
    expect(() => validarImagen(archivo("image/gif", 10))).toThrow(/JPG, PNG/);
    expect(() => validarImagen(archivo("application/pdf", 10))).toThrow();
    expect(() =>
      validarImagen(archivo("image/jpeg", 3 * 1024 * 1024 + 1)),
    ).toThrow(/3 MB/);
  });

  it("un campo de archivo vacío cuenta como «sin foto»", () => {
    const f = new FormData();
    f.set("imagen", new File([], ""));
    expect(imagenDelFormulario(f)).toBeNull();
    f.set("imagen", archivo("image/png", 5));
    expect(imagenDelFormulario(f)).toBeInstanceOf(File);
  });

  it("solo borra fotos subidas desde la app, nunca las del seed", async () => {
    const base = "https://abc.public.blob.vercel-storage.com";
    expect(esSubida(`${base}/subidas/insumos/mora-x.webp`)).toBe(true);
    expect(esSubida(`${base}/productos/copa-rosinelda.jpg`)).toBe(false);
    expect(esSubida("no es una url")).toBe(false);
    await borrarImagen(`${base}/sitio/fresa.png`);
    await borrarImagen(null);
    expect(del).not.toHaveBeenCalled();
    await borrarImagen(`${base}/subidas/productos/copa-x.webp`);
    expect(del).toHaveBeenCalledOnce();
  });
});
