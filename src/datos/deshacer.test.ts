import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { cargarHistorial } from "@/db/semilla/historial";
import {
  deshacer,
  eliminarConDeshacer,
  estadoDeshacer,
  rehacer,
} from "./deshacer";

let db: Db;
let cerrar: () => void;
let quien: string;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  await cargarHistorial(db, { dias: 2, ahora: Date.UTC(2026, 11, 12, 22) });
  const [u] = await db.select({ id: t.usuario.id }).from(t.usuario).limit(1);
  quien = u?.id ?? "";
}, 120_000);
afterAll(() => cerrar());

const fila = (id: number) =>
  db.query.producto.findFirst({ where: eq(t.producto.id, id) });
const recetaDe = (id: number) =>
  db.select().from(t.receta).where(eq(t.receta.productoId, id));

describe("deshacer en bodega", () => {
  it("deshace un producto vendido (archivado) y uno nuevo (borrado), con su receta, y los rehace", async () => {
    const [vendida] = await db
      .select({ id: t.ventaDetalle.productoId })
      .from(t.ventaDetalle)
      .limit(1);
    const [c] = await db.select().from(t.categoria).limit(1);
    const [nuevo] = await db
      .insert(t.producto)
      .values({
        nombre: "Prueba deshacer",
        slug: "prueba-deshacer",
        precioCentavos: 100,
        categoriaId: c?.id ?? 1,
      })
      .returning();
    const a = vendida?.id ?? 0;
    const b = nuevo?.id ?? 0;
    const antesA = await fila(a);
    const recetaA = await recetaDe(a);
    expect(recetaA.length).toBeGreaterThan(0);

    await eliminarConDeshacer(db, quien, { productos: [a, b], insumos: [] });
    expect((await fila(a))?.eliminadoEn).toBeTruthy();
    expect(await fila(b)).toBeUndefined();
    expect((await estadoDeshacer(db, quien)).deshacer).toMatch(/y 1 más/);

    await deshacer(db, quien);
    const despuesA = await fila(a);
    expect(despuesA?.slug).toBe(antesA?.slug);
    expect(despuesA?.eliminadoEn).toBeNull();
    expect(despuesA?.activo).toBe(antesA?.activo);
    expect((await recetaDe(a)).length).toBe(recetaA.length);
    expect((await fila(b))?.nombre).toBe("Prueba deshacer");
    expect((await estadoDeshacer(db, quien)).rehacer).toBeTruthy();

    await rehacer(db, quien);
    expect((await fila(a))?.eliminadoEn).toBeTruthy();
    expect(await fila(b)).toBeUndefined();
  });

  it("recuerda solo los tres últimos y un cambio nuevo descarta el rehacer", async () => {
    const insumos = await db
      .select({ id: t.insumo.id })
      .from(t.insumo)
      .where(eq(t.insumo.activo, true));
    const usados = new Set(
      (await db.select({ id: t.receta.insumoId }).from(t.receta)).map(
        (r) => r.id,
      ),
    );
    const libres = insumos.filter((i) => !usados.has(i.id)).slice(0, 4);
    if (libres.length < 4) return;
    for (const l of libres)
      await eliminarConDeshacer(db, quien, { productos: [], insumos: [l.id] });
    const filas = await db
      .select()
      .from(t.cambioBodega)
      .where(eq(t.cambioBodega.usuarioId, quien));
    expect(filas.length).toBe(3);
    await deshacer(db, quien);
    expect((await estadoDeshacer(db, quien)).rehacer).toBeTruthy();
    const i = await db.query.insumo.findFirst({
      where: eq(t.insumo.id, libres[3]?.id ?? 0),
    });
    expect(i?.eliminadoEn ?? null).toBeNull();
    await deshacer(db, quien);
    await deshacer(db, quien);
    await expect(deshacer(db, quien)).rejects.toThrow(/nada que deshacer/);
  });
});
