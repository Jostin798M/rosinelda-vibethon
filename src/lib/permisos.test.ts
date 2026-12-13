import { describe, expect, it } from "vitest";
import { PERMISOS, type Permiso, puede } from "./permisos";

const todos = Object.keys(PERMISOS) as Permiso[];

describe("permisos", () => {
  it("el administrador puede todo", () => {
    for (const p of todos) expect(puede("admin", p), p).toBe(true);
  });

  it("el cajero vende y consulta", () => {
    for (const p of [
      "panel:ver",
      "venta:crear",
      "venta:consultar",
      "factura:consultar",
      "catalogo:consultar",
    ] as const) {
      expect(puede("cajero", p), p).toBe(true);
    }
  });

  it("el cajero no edita catálogo, precios, inventario ni nada administrativo", () => {
    for (const p of [
      "catalogo:editar",
      // Bodega y el historial de cierres son solo de administración.
      "inventario:consultar",
      "cierres:consultar",
      "insumos:consultar",
      "inventario:editar",
      "factura:anular",
      "sitio:editar",
      "usuarios:gestionar",
      "ajustes:editar",
    ] as const) {
      expect(puede("cajero", p), p).toBe(false);
    }
  });

  it("todo permiso de edición está reservado al administrador", () => {
    for (const p of todos.filter((p) => /editar|anular|gestionar/.test(p))) {
      expect(PERMISOS[p]).toEqual(["admin"]);
    }
  });

  it("sin sesión o con un rol desconocido no se puede nada", () => {
    for (const p of todos) {
      expect(puede(null, p)).toBe(false);
      expect(puede(undefined, p)).toBe(false);
      expect(puede("", p)).toBe(false);
      expect(puede("superusuario", p)).toBe(false);
      expect(puede("Admin", p)).toBe(false);
    }
  });
});
