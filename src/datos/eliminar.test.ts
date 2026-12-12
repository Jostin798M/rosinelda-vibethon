import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { cargarHistorial } from "@/db/semilla/historial";
import { eliminarProducto, listarProductos } from "./catalogo";
import { eliminarInsumo, listarInsumos } from "./inventario";

let db: Db;
let cerrar: () => void;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  await cargarHistorial(db, { dias: 2, ahora: Date.UTC(2026, 11, 12, 22) });
}, 120_000);
afterAll(() => cerrar());

describe("eliminar productos e insumos", () => {
  it("un producto vendido sale de las listas pero queda para las facturas", async () => {
    const [vendida] = await db
      .select({ id: t.ventaDetalle.productoId })
      .from(t.ventaDetalle)
      .limit(1);
    if (!vendida) throw new Error("sin ventas");
    expect(await eliminarProducto(db, vendida.id)).toBe("archivado");
    const lista = await listarProductos(db, {});
    expect(lista.some((p) => p.id === vendida.id)).toBe(false);
    const sigue = await db.query.producto.findFirst({
      where: eq(t.producto.id, vendida.id),
    });
    expect(sigue?.eliminadoEn).toBeTruthy();
    expect(sigue?.activo).toBe(false);
  });

  it("un producto sin ventas se borra del todo", async () => {
    const [c] = await db.select().from(t.categoria).limit(1);
    const [nuevo] = await db
      .insert(t.producto)
      .values({
        nombre: "Prueba borrar",
        slug: "prueba-borrar",
        precioCentavos: 100,
        categoriaId: c?.id ?? 1,
      })
      .returning();
    expect(await eliminarProducto(db, nuevo?.id ?? 0)).toBe("borrado");
    expect(
      await db.query.producto.findFirst({
        where: eq(t.producto.id, nuevo?.id ?? 0),
      }),
    ).toBeUndefined();
  });

  it("un insumo en una receta no se elimina y dice dónde está", async () => {
    const [r] = await db.select().from(t.receta).limit(1);
    if (!r) throw new Error("sin recetas");
    await expect(eliminarInsumo(db, r.insumoId)).rejects.toThrow(/Lo llevan/);
  });

  it("un insumo sin recetas y con movimientos sale de bodega y libera el nombre", async () => {
    const insumos = await listarInsumos(db);
    const libre = insumos.find((i) => i.productosQueLoUsan === 0);
    if (!libre) return;
    await db.insert(t.movimientoInventario).values({
      insumoId: libre.id,
      tipo: "ajuste",
      cantidad: 0,
    } as typeof t.movimientoInventario.$inferInsert);
    expect(await eliminarInsumo(db, libre.id)).toBe("archivado");
    const despues = await listarInsumos(db);
    expect(despues.some((i) => i.id === libre.id)).toBe(false);
    const fila = await db.query.insumo.findFirst({
      where: eq(t.insumo.id, libre.id),
    });
    expect(fila?.nombre).toBe(`${libre.nombre} (eliminado)`);
  });
});
