import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  abrirTurno,
  cerrarTurno,
  entrarATurno,
  liberarCaja,
  listarCajas,
  mudarTurno,
  puestoDe,
  resumenDeTurno,
} from "./cajas";

let db: Db;
let cerrar: () => void;
let mayra: string;
let luis: string;
let c1: number;
let c2: number;
let t1: number;
let t2: number;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  const id = async (correo: string) =>
    (await db.query.usuario.findFirst({ where: eq(t.usuario.email, correo) }))
      ?.id ?? "";
  mayra = await id("caja@rosinelda.test");
  luis = await id("caja2@rosinelda.test");
  [c1, c2] = (await listarCajas(db)).map((c) => c.id);
  t1 = await abrirTurno(db, {
    cajaId: c1,
    fondoCentavos: 2000,
    usuarioId: mayra,
  });
  await entrarATurno(db, { usuarioId: mayra, turnoId: t1 });
});
afterAll(() => cerrar());

describe("una persona por caja", () => {
  it("la semilla trae dos cajeros", () => {
    expect([mayra, luis]).not.toContain("");
  });

  it("nadie más entra a una caja en uso", async () => {
    await expect(
      entrarATurno(db, { usuarioId: luis, turnoId: t1 }),
    ).rejects.toThrow(/ya la está usando Mayra/);
    const [caja1] = await listarCajas(db);
    expect(caja1.ocupante?.usuarioId).toBe(mayra);
  });

  it("quien ya está en una caja no entra a otra: se cambia llevándose su cajón", async () => {
    t2 = await abrirTurno(db, {
      cajaId: c2,
      fondoCentavos: 1000,
      usuarioId: luis,
    });
    await expect(
      entrarATurno(db, { usuarioId: mayra, turnoId: t2 }),
    ).rejects.toThrow(/Cambiarme de caja/);
    await entrarATurno(db, { usuarioId: luis, turnoId: t2 });

    // Intercambio con un compañero: cada uno con su cajón.
    await mudarTurno(db, { usuarioId: mayra, haciaCajaId: c2 });
    expect((await puestoDe(db, mayra))?.cajaId).toBe(c2);
    expect((await puestoDe(db, luis))?.cajaId).toBe(c1);
    expect((await resumenDeTurno(db, t1)).fondoCentavos).toBe(2000);
    // La hora es la de apertura de la caja, no la del cambio.
    const p = await puestoDe(db, mayra);
    const r = await resumenDeTurno(db, t1);
    expect(p?.abiertoEn.getTime()).toBe(r.abiertoEn.getTime());
  });

  it("administración libera una caja abandonada; nadie se cambia a ella hasta cerrarla", async () => {
    // Luis (ahora en Caja 1) se fue sin cerrar.
    expect(await liberarCaja(db, t2)).toBe("Luis Cevallos");
    await expect(liberarCaja(db, t2)).rejects.toThrow(/ya está libre/);
    await expect(
      mudarTurno(db, { usuarioId: mayra, haciaCajaId: c1 }),
    ).rejects.toThrow(/sin nadie/);
    // Luis vuelve a entrar a esa caja y la cierra.
    await entrarATurno(db, { usuarioId: luis, turnoId: t2 });
    const esperado = (await resumenDeTurno(db, t2)).esperadoCentavos;
    await cerrarTurno(db, {
      turnoId: t2,
      conteo: { m1: esperado },
      usuarioId: luis,
    });
    // Al cerrar queda libre para abrir otra.
    expect(await puestoDe(db, luis)).toBeNull();
    const [caja1] = await listarCajas(db);
    expect(caja1.ocupante).toBeNull();
  });
});
