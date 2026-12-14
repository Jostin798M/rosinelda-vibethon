import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

const { claveDeFactura, enlaceDeFactura, idDeClave } = await import(
  "./factura-publica"
);

let antes: string | undefined;
beforeAll(() => {
  antes = process.env.BETTER_AUTH_SECRET;
  process.env.BETTER_AUTH_SECRET = "secreto-de-prueba-para-las-facturas";
});
afterAll(() => {
  process.env.BETTER_AUTH_SECRET = antes;
});

describe("enlace público de la factura", () => {
  it("la clave firmada abre su propia factura", () => {
    expect(idDeClave(claveDeFactura(42))).toBe(42);
    expect(enlaceDeFactura(42)).toMatch(/\/f\/42-[\w-]{22}$/);
  });

  it("cambiar el número no abre otra factura", () => {
    const firma = claveDeFactura(42).split("-").slice(1).join("-");
    expect(idDeClave(`43-${firma}`)).toBeNull();
    expect(idDeClave(`1-${firma}`)).toBeNull();
  });

  it("rechaza firmas alteradas y claves mal formadas", () => {
    const clave = claveDeFactura(7);
    const ultima = clave.at(-1) === "A" ? "B" : "A";
    expect(idDeClave(clave.slice(0, -1) + ultima)).toBeNull();
    for (const mala of ["", "7", "7-", "abc-123", `7-${"x".repeat(21)}`])
      expect(idDeClave(mala)).toBeNull();
  });

  it("con otro secreto, la misma clave ya no sirve", () => {
    const clave = claveDeFactura(42);
    process.env.BETTER_AUTH_SECRET = "otro-secreto";
    expect(idDeClave(clave)).toBeNull();
    process.env.BETTER_AUTH_SECRET = "secreto-de-prueba-para-las-facturas";
  });
});
