import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { crearDbDePrueba } from "@/db/prueba";
import { cambiarActivo, crearCategoria, guardarProducto } from "./catalogo";
import {
  calcularPorciones,
  detalleDeProducto,
  disponibilidadDeProductos,
  estadoDe,
} from "./disponibilidad";
import { crearInsumo, registrarAjuste } from "./inventario";

describe("calcularPorciones", () => {
  it("manda el básico que alcanza para menos", () => {
    expect(
      calcularPorciones([
        { nombre: "Helado", cantidad: 80, stock: 800, basico: true }, // 10
        { nombre: "Fresa", cantidad: 60, stock: 250, basico: true }, // 4
        { nombre: "Crema", cantidad: 40, stock: 1000 }, // 25
      ]),
    ).toEqual({ porciones: 4, limitante: "Fresa" });
  });

  it("si falta algo que no es básico, se sigue vendiendo sin eso", () => {
    expect(
      calcularPorciones([
        { nombre: "Helado", cantidad: 80, stock: 800, basico: true }, // 10
        { nombre: "Barquillos", cantidad: 2, stock: 0 }, // se acabó
      ]),
    ).toEqual({ porciones: 10, limitante: "Helado" });
  });

  it("sin básicos marcados, se vende mientras quede algún ingrediente", () => {
    expect(
      calcularPorciones([
        { nombre: "Fresa", cantidad: 60, stock: 250 }, // 4
        { nombre: "Crema", cantidad: 40, stock: 0 },
      ]),
    ).toEqual({ porciones: 4, limitante: "Fresa" });
  });

  it("redondea hacia abajo: media porción no se puede servir", () => {
    expect(
      calcularPorciones([{ nombre: "Helado", cantidad: 80, stock: 159 }])
        .porciones,
    ).toBe(1);
  });

  it("sin stock o sin receta, cero porciones", () => {
    expect(
      calcularPorciones([{ nombre: "Conos", cantidad: 1, stock: 0 }]),
    ).toEqual({ porciones: 0, limitante: "Conos" });
    expect(calcularPorciones([])).toEqual({ porciones: 0, limitante: null });
  });

  it.each([
    [0, "agotado"],
    [1, "pocas"],
    [5, "pocas"],
    [6, "disponible"],
  ] as const)("%i porciones → %s", (n, estado) => {
    expect(estadoDe(n)).toBe(estado);
  });
});

describe("disponibilidadDeProductos", () => {
  let db: Db;
  let cerrar: () => void;
  beforeAll(async () => {
    ({ db, cerrar } = await crearDbDePrueba());
  });
  afterAll(() => cerrar());

  it("calcula cada producto activo con su insumo limitante", async () => {
    const cat = await crearCategoria(db, {
      nombre: "Copas",
      descripcion: null,
      orden: 1,
      activa: true,
    });
    const helado = await crearInsumo(
      db,
      {
        nombre: "Helado",
        tipo: "helado",
        unidad: "g",
        stockMinimo: 0,
        stockInicial: 800,
        capacidad: null,
      },
      null,
    );
    const cono = await crearInsumo(
      db,
      {
        nombre: "Conos",
        tipo: "empaque",
        unidad: "unidad",
        stockMinimo: 0,
        stockInicial: 3,
        capacidad: null,
      },
      null,
    );
    const base = {
      categoriaId: cat,
      descripcion: null,
      precioCentavos: 100,
      imagenUrl: null,
      activo: true,
      destacado: false,
    };
    await guardarProducto(db, null, { ...base, nombre: "Cono simple" }, [
      // En un cono simple, el cono es básico: sin él no se vende.
      { insumoId: helado, cantidad: 80, basico: true },
      { insumoId: cono, cantidad: 1, basico: true },
    ]);
    await guardarProducto(db, null, { ...base, nombre: "Copa doble" }, [
      { insumoId: helado, cantidad: 160, basico: true },
    ]);
    const oculto = await guardarProducto(
      db,
      null,
      { ...base, nombre: "Inactivo" },
      [{ insumoId: helado, cantidad: 1 }],
    );
    await cambiarActivo(db, oculto, false);

    const lista = await disponibilidadDeProductos(db);
    expect(
      lista.map((p) => [p.nombre, p.porciones, p.limitante, p.estado]),
    ).toEqual([
      ["Cono simple", 3, "Conos", "pocas"],
      ["Copa doble", 5, "Helado", "pocas"],
    ]);

    await registrarAjuste(
      db,
      { insumoId: cono, stockContado: 0, nota: "Se rompieron" },
      null,
    );
    const [cono2] = await disponibilidadDeProductos(db);
    expect(cono2).toMatchObject({
      nombre: "Cono simple",
      porciones: 0,
      estado: "agotado",
    });

    const todos = await disponibilidadDeProductos(db, {
      incluirInactivos: true,
    });
    expect(todos.find((p) => p.id === oculto)?.activo).toBe(false);

    const cono2Id = cono2.id;
    const ficha = await detalleDeProducto(db, cono2Id);
    expect(ficha).toMatchObject({
      categoria: "Copas",
      porciones: 0,
      limitante: "Conos",
    });
    expect(
      ficha?.receta.map((l) => [l.nombre, l.cantidad, l.stock, l.alcanza]),
    ).toEqual([
      ["Conos", 1, 0, 0],
      ["Helado", 80, 800, 10],
    ]);
    expect(await detalleDeProducto(db, 999_999)).toBeNull();
  });
});
