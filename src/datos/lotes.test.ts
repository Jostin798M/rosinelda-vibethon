import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { insumo, loteInsumo, movimientoInventario } from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import {
  crearInsumo,
  darDeBajaLote,
  lotesDeInsumo,
  moverStock,
  registrarIngreso,
  registrarMerma,
} from "./inventario";

let db: Db;
let cerrar: () => void;
beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
});
afterAll(() => cerrar());

const dia = (n: number) => new Date(Date.UTC(2026, 11, n, 15));

describe("lotes de un insumo", () => {
  it("las salidas se descuentan del lote que vence primero", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Fresa de prueba",
        unidad: "g",
        tipo: "fruta",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 0,
        vidaUtilDias: 5,
      },
      null,
    );
    // Llega después pero vence antes: sale primero.
    await registrarIngreso(
      db,
      {
        insumoId: id,
        cantidad: 1000,
        costoCentavos: 300,
        entradaEn: dia(1),
        expiraEn: dia(20),
      },
      null,
    );
    await registrarIngreso(
      db,
      {
        insumoId: id,
        cantidad: 500,
        costoCentavos: 200,
        entradaEn: dia(2),
        expiraEn: dia(6),
      },
      null,
    );
    // Sin vencimiento escrito: se propone con la vida útil (5 días).
    await registrarIngreso(
      db,
      { insumoId: id, cantidad: 100, entradaEn: dia(3) },
      null,
    );
    await db.transaction((tx) =>
      moverStock(tx, { insumoId: id, tipo: "venta", cantidad: -600 }),
    );
    // Vence primero el del día 2 (500, vence el 6), luego el del día 3
    // (100, vence el 8 por su vida útil): la venta de 600 los vacía.
    const lotes = await lotesDeInsumo(db, id);
    expect(
      lotes.map((l) => [l.cantidadRestante, l.expiraEn?.getTime()]),
    ).toEqual([[1000, dia(20).getTime()]]);
  });

  it("merma con motivo y baja de un lote vencido", async () => {
    const id = await crearInsumo(
      db,
      {
        nombre: "Crema de prueba",
        unidad: "g",
        tipo: "lacteo",
        capacidad: null,
        stockMinimo: 0,
        stockInicial: 0,
      },
      null,
    );
    await registrarIngreso(
      db,
      { insumoId: id, cantidad: 400, entradaEn: dia(1), expiraEn: dia(3) },
      null,
    );
    await registrarIngreso(
      db,
      { insumoId: id, cantidad: 600, entradaEn: dia(2), expiraEn: dia(9) },
      null,
    );
    await registrarMerma(
      db,
      { insumoId: id, cantidad: 50, motivo: "danado" },
      null,
    );
    const [vencido] = await lotesDeInsumo(db, id);
    expect(vencido.cantidadRestante).toBe(350);
    expect(await darDeBajaLote(db, vencido.id, "vencido", null)).toBe(350);
    const fila = await db.query.insumo.findFirst({ where: eq(insumo.id, id) });
    expect(fila?.stockActual).toBe(600);
    const movs = await db
      .select({
        motivo: movimientoInventario.motivo,
        cantidad: movimientoInventario.cantidad,
      })
      .from(movimientoInventario)
      .where(eq(movimientoInventario.insumoId, id));
    expect(movs.filter((m) => m.motivo)).toEqual([
      { motivo: "danado", cantidad: -50 },
      { motivo: "vencido", cantidad: -350 },
    ]);
    const lotes = await db
      .select()
      .from(loteInsumo)
      .where(eq(loteInsumo.insumoId, id));
    expect(lotes.find((l) => l.id === vencido.id)?.bajaEn).not.toBeNull();
    await expect(
      darDeBajaLote(db, vencido.id, "vencido", null),
    ).rejects.toThrow(/ya se dio de baja/);
  });
});
