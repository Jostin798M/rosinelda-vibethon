import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { avisosPendientes, pedirReposicion } from "./avisos";

let db: Db;
let cerrar: () => void;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
}, 120_000);
afterAll(() => cerrar());

describe("pedir reposición desde la caja", () => {
  it("crea un aviso y, si lo vuelven a pedir sin verlo, suma en vez de repetir", async () => {
    const [p] = await db.select().from(t.producto).limit(1);
    if (!p) throw new Error("sin productos");
    // Que un ingrediente quede bajo, para que el aviso diga qué traer.
    const [r] = await db
      .select()
      .from(t.receta)
      .where(eq(t.receta.productoId, p.id));
    if (r)
      await db
        .update(t.insumo)
        .set({ stockActual: 0 })
        .where(eq(t.insumo.id, r.insumoId));

    await pedirReposicion(db, {
      productoId: p.id,
      quien: "Mayra",
      caja: "Caja 1",
    });
    const otra = await pedirReposicion(db, {
      productoId: p.id,
      quien: "Luis",
      caja: "Caja 2",
    });
    expect(otra.veces).toBe(2);

    const { avisos } = await avisosPendientes(db);
    const deEste = avisos.filter(
      (a) => a.tipo === "reposicion" && a.titulo === `Reponer ${p.nombre}`,
    );
    expect(deEste).toHaveLength(1);
    expect(deEste[0]?.veces).toBe(2);
    expect(deEste[0]?.detalle).toContain("Luis desde Caja 2");
    if (r) expect(deEste[0]?.faltan.map((f) => f.id)).toContain(r.insumoId);
  });

  it("un producto que no existe se explica", async () => {
    await expect(
      pedirReposicion(db, { productoId: 999_999, quien: "Mayra", caja: null }),
    ).rejects.toThrow("Ese producto no existe.");
  });
});
