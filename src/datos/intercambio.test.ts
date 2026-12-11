import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  abrirTurno,
  cajerosParaIntercambio,
  entrarATurno,
  intercambiarCajas,
  listarCajas,
  puestoDe,
  resumenDeTurno,
} from "./cajas";

let db: Db;
let cerrar: () => void;
let mayra: string;
let luis: string;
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
  const [c1, c2] = await listarCajas(db);
  t1 = await abrirTurno(db, {
    cajaId: c1.id,
    fondoCentavos: 2000,
    usuarioId: mayra,
  });
  t2 = await abrirTurno(db, {
    cajaId: c2.id,
    fondoCentavos: 1000,
    usuarioId: luis,
  });
});
afterAll(() => cerrar());

describe("puestos e intercambio de caja", () => {
  it("la semilla trae dos cajeros", () => {
    expect(mayra).not.toBe("");
    expect(luis).not.toBe("");
  });

  it("cada cajero queda en su caja y se ve quién atiende", async () => {
    await entrarATurno(db, { usuarioId: mayra, turnoId: t1 });
    await entrarATurno(db, { usuarioId: luis, turnoId: t2 });
    expect((await puestoDe(db, mayra))?.caja).toBe("Caja 1");
    const cajas = await listarCajas(db);
    expect(cajas.map((c) => c.cajeros)).toEqual([
      ["Mayra Andrade"],
      ["Luis Cevallos"],
    ]);
    const { yo, otros } = await cajerosParaIntercambio(db, mayra);
    expect(yo?.caja).toBe("Caja 1");
    expect(otros.map((o) => o.nombre)).toEqual(["Luis Cevallos"]);
  });

  it("no deja llevarse más efectivo del que hay", async () => {
    await expect(
      intercambiarCajas(db, {
        usuarioId: mayra,
        conUsuarioId: luis,
        llevoCentavos: 999999,
      }),
    ).rejects.toThrow(/no alcanza/);
    // No cambió nada.
    expect((await puestoDe(db, mayra))?.caja).toBe("Caja 1");
  });

  it("intercambian; el efectivo que se llevan queda como traslado", async () => {
    const r = await intercambiarCajas(db, {
      usuarioId: mayra,
      conUsuarioId: luis,
      llevoCentavos: 500,
    });
    expect(r).toMatchObject({ yoAhora: "Caja 2", otroAhora: "Caja 1" });
    expect((await puestoDe(db, mayra))?.caja).toBe("Caja 2");
    expect((await puestoDe(db, luis))?.caja).toBe("Caja 1");
    const r1 = await resumenDeTurno(db, t1);
    const r2 = await resumenDeTurno(db, t2);
    expect(r1.esperadoCentavos).toBe(1500);
    expect(r2.esperadoCentavos).toBe(1500);
    expect(r1.cambios.map((c) => [c.nombre, c.entra, c.motivo])).toEqual(
      expect.arrayContaining([
        ["Mayra Andrade", false, "intercambio"],
        ["Luis Cevallos", true, "intercambio"],
      ]),
    );
  });

  it("no se intercambia con alguien de la misma caja", async () => {
    await entrarATurno(db, { usuarioId: luis, turnoId: t2 });
    await expect(
      intercambiarCajas(db, { usuarioId: mayra, conUsuarioId: luis }),
    ).rejects.toThrow(/misma caja/);
  });
});
