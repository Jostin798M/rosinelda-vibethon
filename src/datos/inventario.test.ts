import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { insumo, movimientoInventario } from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { ErrorDeNegocio } from "./errores";
import {
  cambiarImagenInsumo,
  crearInsumo,
  editarInsumo,
  historialDeInsumo,
  listarInsumos,
  moverStock,
  registrarAjuste,
  registrarIngreso,
} from "./inventario";

let db: Db;
let cerrar: () => void;
beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
});
afterAll(() => cerrar());

/** El stock debe ser siempre la suma de sus movimientos. */
async function cuadra(insumoId: number) {
  const fila = await db.query.insumo.findFirst({
    where: eq(insumo.id, insumoId),
  });
  const movs = await db
    .select()
    .from(movimientoInventario)
    .where(eq(movimientoInventario.insumoId, insumoId));
  const suma = movs.reduce((s, m) => s + m.cantidad, 0);
  expect(fila?.stockActual).toBe(suma);
  return fila?.stockActual;
}

describe("inventario", () => {
  it("crea un insumo con su stock inicial como primer movimiento", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Leche",
        unidad: "ml",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 2000,
        stockInicial: 10000,
      },
      null,
    );
    expect(await cuadra(id)).toBe(10000);
    const [mov] = await historialDeInsumo(db, id);
    expect(mov).toMatchObject({
      tipo: "ingreso",
      cantidad: 10000,
      stockResultante: 10000,
    });
  });

  it("un insumo sin stock inicial no crea movimiento", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Canela",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 0,
      },
      null,
    );
    expect(await historialDeInsumo(db, id)).toHaveLength(0);
  });

  it("no permite dos insumos con el mismo nombre y lo explica", async () => {
    await expect(
      crearInsumo(
        db,
        {
          nombre: "Leche",
          unidad: "ml",
          tipo: "otro",
          capacidad: null,
          stockMinimo: 0,
          stockInicial: 0,
        },
        null,
      ),
    ).rejects.toThrow(/Ya existe un insumo llamado «Leche»/);
  });

  it("un ingreso suma y queda en el historial", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Fresa",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 500,
        stockInicial: 1000,
      },
      null,
    );
    expect(
      await registrarIngreso(
        db,
        { insumoId: id, cantidad: 2500, nota: "Mercado" },
        null,
      ),
    ).toBe(3500);
    expect(await cuadra(id)).toBe(3500);
    await expect(
      registrarIngreso(db, { insumoId: id, cantidad: 0 }, null),
    ).rejects.toThrow(ErrorDeNegocio);
    await expect(
      registrarIngreso(db, { insumoId: id, cantidad: -5 }, null),
    ).rejects.toThrow(ErrorDeNegocio);
  });

  it("nunca deja el stock negativo y no registra nada si falla", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Mango",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 300,
      },
      null,
    );
    await expect(
      db.transaction((tx) =>
        moverStock(tx, { insumoId: id, tipo: "venta", cantidad: -301 }),
      ),
    ).rejects.toThrow(/No hay suficiente mango: quedan 300 g/);
    expect(await cuadra(id)).toBe(300);
    expect(await historialDeInsumo(db, id)).toHaveLength(1);
    // Exactamente hasta cero sí se puede.
    await db.transaction((tx) =>
      moverStock(tx, { insumoId: id, tipo: "venta", cantidad: -300 }),
    );
    expect(await cuadra(id)).toBe(0);
  });

  it("si una línea de una transacción falla, se revierte todo", async () => {
    const a = await crearInsumo(
      db,
      {
        nombre: "Azúcar",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 1000,
      },
      null,
    );
    const b = await crearInsumo(
      db,
      {
        nombre: "Crema",
        unidad: "ml",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 50,
      },
      null,
    );
    await expect(
      db.transaction(async (tx) => {
        await moverStock(tx, { insumoId: a, tipo: "venta", cantidad: -100 });
        await moverStock(tx, { insumoId: b, tipo: "venta", cantidad: -60 });
      }),
    ).rejects.toThrow(/No hay suficiente crema/);
    expect(await cuadra(a)).toBe(1000);
    expect(await cuadra(b)).toBe(50);
  });

  it("rechaza cantidades con decimales o cero", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Coco",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 10,
      },
      null,
    );
    for (const cantidad of [0, 1.5, Number.NaN]) {
      await expect(
        db.transaction((tx) =>
          moverStock(tx, { insumoId: id, tipo: "ajuste", cantidad }),
        ),
      ).rejects.toThrow(ErrorDeNegocio);
    }
  });

  it("el ajuste registra la diferencia contra el conteo físico", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Banano",
        unidad: "unidad",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 10,
        stockInicial: 40,
      },
      null,
    );
    expect(
      await registrarAjuste(
        db,
        { insumoId: id, stockContado: 34, nota: "6 maduros de más" },
        null,
      ),
    ).toBe(34);
    const [ultimo] = await historialDeInsumo(db, id);
    expect(ultimo).toMatchObject({
      tipo: "ajuste",
      cantidad: -6,
      stockResultante: 34,
      nota: "6 maduros de más",
    });
    expect(
      await registrarAjuste(
        db,
        { insumoId: id, stockContado: 36, nota: "Se encontraron 2" },
        null,
      ),
    ).toBe(36);
    expect(await cuadra(id)).toBe(36);
  });

  it("el ajuste exige motivo y un cambio real", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Kiwi",
        unidad: "unidad",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 5,
      },
      null,
    );
    await expect(
      registrarAjuste(db, { insumoId: id, stockContado: 4, nota: "  " }, null),
    ).rejects.toThrow(/motivo/);
    await expect(
      registrarAjuste(db, { insumoId: id, stockContado: 5, nota: "x" }, null),
    ).rejects.toThrow(/nada que ajustar/);
    await expect(
      registrarAjuste(db, { insumoId: id, stockContado: -1, nota: "x" }, null),
    ).rejects.toThrow(ErrorDeNegocio);
  });

  it("editar no cambia la unidad ni el stock, y respeta nombres únicos", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Chocolate",
        unidad: "g",
        tipo: "otro",
        capacidad: null,
        stockMinimo: 100,
        stockInicial: 900,
      },
      null,
    );
    await editarInsumo(db, id, {
      nombre: "Chocolate amargo",
      tipo: "cafeteria",
      stockMinimo: 300,
      capacidad: 2000,
      activo: true,
    });
    const fila = await db.query.insumo.findFirst({ where: eq(insumo.id, id) });
    expect(fila).toMatchObject({
      nombre: "Chocolate amargo",
      unidad: "g",
      stockActual: 900,
      stockMinimo: 300,
    });
    await expect(
      editarInsumo(db, id, {
        nombre: "Leche",
        tipo: "lacteo",
        stockMinimo: 0,
        capacidad: null,
        activo: true,
      }),
    ).rejects.toThrow(/Ya existe/);
  });

  it("lista primero los insumos bajo el mínimo", async () => {
    const lista = await listarInsumos(db);
    const primerNormal = lista.findIndex((i) => !i.bajoMinimo);
    expect(lista.slice(primerNormal).some((i) => i.bajoMinimo)).toBe(false);
    expect(lista.find((i) => i.nombre === "Mango")?.bajoMinimo).toBe(true);
    expect(lista.find((i) => i.nombre === "Leche")?.bajoMinimo).toBe(false);
  });

  it("la capacidad de bodega debe cubrir el mínimo", async () => {
    const datos = {
      nombre: "Taxo",
      unidad: "g" as const,
      tipo: "fruta" as const,
      stockMinimo: 500,
      stockInicial: 0,
    };
    await expect(
      crearInsumo(db, { ...datos, capacidad: 400 }, null),
    ).rejects.toThrow(/no puede ser menor que el stock mínimo/);
    await expect(
      crearInsumo(db, { ...datos, capacidad: 0 }, null),
    ).rejects.toThrow(/mayor que cero/);
    const id = await crearInsumo(db, { ...datos, capacidad: 2000 }, null);
    await expect(
      editarInsumo(db, id, {
        nombre: "Taxo",
        tipo: "fruta",
        stockMinimo: 3000,
        capacidad: 2000,
        activo: true,
      }),
    ).rejects.toThrow(/no puede ser menor/);
    const [fila] = (await listarInsumos(db)).filter((i) => i.id === id);
    expect(fila).toMatchObject({
      tipo: "fruta",
      capacidad: 2000,
      imagenUrl: null,
    });
  });

  it("cambia la foto y devuelve la anterior para borrarla", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Mora",
        unidad: "g",
        tipo: "fruta",
        stockMinimo: 0,
        capacidad: null,
        stockInicial: 0,
      },
      null,
    );
    expect(
      await cambiarImagenInsumo(db, id, "https://x/mora-1.webp"),
    ).toBeNull();
    expect(await cambiarImagenInsumo(db, id, null)).toBe(
      "https://x/mora-1.webp",
    );
    await expect(cambiarImagenInsumo(db, 999_999, null)).rejects.toThrow(
      /no existe/,
    );
  });
});
