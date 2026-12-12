import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { receta } from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import {
  cambiarActivo,
  crearCategoria,
  type DatosProducto,
  editarCategoria,
  guardarProducto,
  listarCategorias,
  listarProductos,
  obtenerProducto,
} from "./catalogo";
import { ErrorDeNegocio } from "./errores";
import { crearInsumo, listarInsumos } from "./inventario";

let db: Db;
let cerrar: () => void;
let copas: number;
let bebidas: number;
let helado: number;
let fresa: number;
let leche: number;

const base = (extra: Partial<DatosProducto> = {}): DatosProducto => ({
  categoriaId: copas,
  nombre: "Copa Rosinelda",
  descripcion: "Helado, fruta y crema",
  precioCentavos: 450,
  imagenUrl: null,
  activo: true,
  destacado: false,
  ...extra,
});

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  copas = await crearCategoria(db, {
    nombre: "Copas",
    descripcion: null,
    orden: 1,
    activa: true,
  });
  bebidas = await crearCategoria(db, {
    nombre: "Bebidas",
    descripcion: null,
    orden: 2,
    activa: true,
  });
  helado = await crearInsumo(
    db,
    {
      nombre: "Helado de vainilla",
      unidad: "g",
      tipo: "otro",
      capacidad: null,
      stockMinimo: 0,
      stockInicial: 5000,
    },
    null,
  );
  fresa = await crearInsumo(
    db,
    {
      nombre: "Fresa",
      unidad: "g",
      tipo: "otro",
      capacidad: null,
      stockMinimo: 0,
      stockInicial: 2000,
    },
    null,
  );
  leche = await crearInsumo(
    db,
    {
      nombre: "Leche",
      unidad: "ml",
      tipo: "otro",
      capacidad: null,
      stockMinimo: 0,
      stockInicial: 3000,
    },
    null,
  );
});
afterAll(() => cerrar());

describe("categorías", () => {
  it("se crean con slug y no se repiten", async () => {
    const lista = await listarCategorias(db);
    expect(lista.map((c) => c.slug)).toEqual(["copas", "bebidas"]);
    await expect(
      crearCategoria(db, {
        nombre: "Copas",
        descripcion: null,
        orden: 9,
        activa: true,
      }),
    ).rejects.toThrow(/Ya existe la categoría «Copas»/);
  });

  it("se editan sin cambiar el slug", async () => {
    await editarCategoria(db, bebidas, {
      nombre: "Bebidas frías",
      descripcion: "Jugos y batidos",
      orden: 2,
      activa: true,
    });
    const cat = (await listarCategorias(db)).find((c) => c.id === bebidas);
    expect(cat).toMatchObject({ nombre: "Bebidas frías", slug: "bebidas" });
  });
});

describe("productos", () => {
  it("se crean con su receta en una sola operación", async () => {
    const id = await guardarProducto(db, null, base(), [
      { insumoId: helado, cantidad: 150 },
      { insumoId: fresa, cantidad: 60 },
    ]);
    const p = await obtenerProducto(db, id);
    expect(p).toMatchObject({
      nombre: "Copa Rosinelda",
      slug: "copa-rosinelda",
      precioCentavos: 450,
    });
    expect(p?.receta.map((l) => [l.nombre, l.cantidad, l.unidad])).toEqual([
      ["Fresa", 60, "g"],
      ["Helado de vainilla", 150, "g"],
    ]);
  });

  it("un nombre repetido recibe otro slug", async () => {
    const id = await guardarProducto(db, null, base(), [
      { insumoId: helado, cantidad: 100 },
    ]);
    expect((await obtenerProducto(db, id))?.slug).toBe("copa-rosinelda-2");
  });

  it("al editar se reemplaza la receta y el slug se conserva", async () => {
    const id = await guardarProducto(
      db,
      null,
      base({ nombre: "Batido de fresa", categoriaId: bebidas }),
      [{ insumoId: fresa, cantidad: 80 }],
    );
    await guardarProducto(
      db,
      id,
      base({
        nombre: "Batido de fresa grande",
        categoriaId: bebidas,
        precioCentavos: 300,
      }),
      [
        { insumoId: fresa, cantidad: 120 },
        { insumoId: leche, cantidad: 250 },
      ],
    );
    const p = await obtenerProducto(db, id);
    expect(p).toMatchObject({
      nombre: "Batido de fresa grande",
      slug: "batido-de-fresa",
      precioCentavos: 300,
    });
    expect(p?.receta).toHaveLength(2);
  });

  it("no se guarda sin receta, con cantidades inválidas ni con insumos repetidos", async () => {
    const casos: Array<Parameters<typeof guardarProducto>[3]> = [
      [],
      [{ insumoId: helado, cantidad: 0 }],
      [{ insumoId: helado, cantidad: 2.5 }],
      [
        { insumoId: helado, cantidad: 10 },
        { insumoId: helado, cantidad: 20 },
      ],
    ];
    for (const lineas of casos) {
      await expect(
        guardarProducto(db, null, base({ nombre: "Inválido" }), lineas),
      ).rejects.toThrow(ErrorDeNegocio);
    }
    expect((await listarProductos(db, { busqueda: "Inválido" })).length).toBe(
      0,
    );
  });

  it("si la receta usa un insumo inexistente, no queda nada a medio guardar", async () => {
    const antes = (await listarProductos(db)).length;
    await expect(
      guardarProducto(db, null, base({ nombre: "Fantasma" }), [
        { insumoId: 99999, cantidad: 10 },
      ]),
    ).rejects.toThrow(/insumo que no existe/);
    expect((await listarProductos(db)).length).toBe(antes);
  });

  it("al editar con una receta inválida se conserva la receta anterior", async () => {
    const id = await guardarProducto(
      db,
      null,
      base({ nombre: "Copa de fresa" }),
      [{ insumoId: fresa, cantidad: 90 }],
    );
    await expect(
      guardarProducto(db, id, base({ nombre: "Copa de fresa" }), [
        { insumoId: 99999, cantidad: 1 },
      ]),
    ).rejects.toThrow();
    const lineas = await db
      .select()
      .from(receta)
      .where(eq(receta.productoId, id));
    expect(lineas).toEqual([
      { productoId: id, insumoId: fresa, cantidad: 90, basico: false },
    ]);
  });

  it("rechaza precios negativos, categorías inexistentes y nombres vacíos", async () => {
    const r = [{ insumoId: helado, cantidad: 10 }];
    await expect(
      guardarProducto(db, null, base({ precioCentavos: -1 }), r),
    ).rejects.toThrow(/precio/);
    await expect(
      guardarProducto(db, null, base({ categoriaId: 999 }), r),
    ).rejects.toThrow(/categoría/);
    await expect(
      guardarProducto(db, null, base({ nombre: "   " }), r),
    ).rejects.toThrow(/nombre/);
  });

  it("se filtran por categoría, búsqueda y estado", async () => {
    const enBebidas = await listarProductos(db, { categoriaId: bebidas });
    expect(enBebidas.map((p) => p.nombre)).toEqual(["Batido de fresa grande"]);
    expect((await listarProductos(db, { busqueda: "fresa" })).length).toBe(2);
    expect(
      (await listarProductos(db, { busqueda: "crema" })).length,
    ).toBeGreaterThan(0); // por la descripción

    const [copa] = await listarProductos(db, { busqueda: "Copa de fresa" });
    await cambiarActivo(db, copa.id, false);
    expect(
      (
        await listarProductos(db, {
          busqueda: "Copa de fresa",
          soloActivos: true,
        })
      ).length,
    ).toBe(0);
    expect(
      (await listarProductos(db, { busqueda: "Copa de fresa" }))[0].activo,
    ).toBe(false);
  });

  it("la búsqueda ignora comodines de SQL", async () => {
    expect((await listarProductos(db, { busqueda: "%" })).length).toBe(
      (await listarProductos(db)).length,
    );
    expect(await listarProductos(db, { busqueda: "_zzz_" })).toHaveLength(0);
  });

  it("cuenta los productos de cada categoría y los insumos de cada receta", async () => {
    const cats = await listarCategorias(db);
    expect(cats.find((c) => c.id === copas)?.productos).toBe(3);
    expect(cats.find((c) => c.id === bebidas)?.productos).toBe(1);
    const [copa] = await listarProductos(db, { busqueda: "Copa Rosinelda" });
    expect(copa.insumosEnReceta).toBe(2);
  });

  it("cuenta en cuántos productos se usa cada insumo", async () => {
    const lista = await listarInsumos(db);
    const usos = Object.fromEntries(
      lista.map((i) => [i.nombre, i.productosQueLoUsan]),
    );
    // Fresa: Copa Rosinelda, Batido y Copa de fresa. Leche: solo el batido.
    expect(usos).toMatchObject({ Fresa: 3, Leche: 1, "Helado de vainilla": 2 });
  });
});
