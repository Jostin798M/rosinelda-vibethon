import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  abrirTurno,
  crearCaja,
  entrarATurno,
  listarCajas,
  mudarTurno,
  puestoDe,
  registrarMovimiento,
  resumenDeTurno,
  trasladosDeTurno,
} from "./cajas";

let db: Db;
let cerrar: () => void;
let mayra: string;
let luis: string;
let c1: number;
let c2: number;
let c3: number;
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
  [c1, c2] = (await listarCajas(db)).map((c) => c.id) as [number, number];
  c3 = await crearCaja(db, "Caja 3");
  t1 = await abrirTurno(db, {
    cajaId: c1,
    fondoCentavos: 2000,
    usuarioId: mayra,
  });
  t2 = await abrirTurno(db, {
    cajaId: c2,
    fondoCentavos: 1000,
    usuarioId: luis,
  });
  await entrarATurno(db, { usuarioId: mayra, turnoId: t1 });
  await entrarATurno(db, { usuarioId: luis, turnoId: t2 });
  // Mayra ya tiene algo en su cajón aparte del fondo.
  await registrarMovimiento(db, {
    turnoId: t1,
    tipo: "entrada",
    montoCentavos: 300,
    motivo: "sencillo",
    usuarioId: mayra,
  });
});
afterAll(() => cerrar());

const cajaDe = async (turnoId: number) =>
  (await db.query.turnoCaja.findFirst({ where: eq(t.turnoCaja.id, turnoId) }))
    ?.cajaId;

describe("cambiarse de caja con todo", () => {
  it("a una caja libre: el turno entero se muda y el cuadre no cambia", async () => {
    const r = await mudarTurno(db, { usuarioId: mayra, haciaCajaId: c3 });
    expect(r).toEqual({ desde: "Caja 1", hacia: "Caja 3", intercambio: false });
    expect(await cajaDe(t1)).toBe(c3);
    expect((await puestoDe(db, mayra))?.caja).toBe("Caja 3");
    expect((await resumenDeTurno(db, t1)).esperadoCentavos).toBe(2300);
    // Caja 1 quedó libre: se puede abrir otra vez.
    const otro = await abrirTurno(db, {
      cajaId: c1,
      fondoCentavos: 0,
      usuarioId: luis,
    });
    expect(otro).toBeGreaterThan(0);
    await db.delete(t.turnoCaja).where(eq(t.turnoCaja.id, otro));
  });

  it("a una caja ocupada: los dos turnos se cruzan y cada quien conserva lo suyo", async () => {
    const r = await mudarTurno(db, { usuarioId: mayra, haciaCajaId: c2 });
    expect(r).toEqual({ desde: "Caja 3", hacia: "Caja 2", intercambio: true });
    expect(await cajaDe(t1)).toBe(c2);
    expect(await cajaDe(t2)).toBe(c3);
    expect((await puestoDe(db, mayra))?.caja).toBe("Caja 2");
    expect((await puestoDe(db, luis))?.caja).toBe("Caja 3");
    expect((await resumenDeTurno(db, t1)).esperadoCentavos).toBe(2300);
    expect((await resumenDeTurno(db, t2)).esperadoCentavos).toBe(1000);
    // No quedó ninguna caja de paso.
    expect((await listarCajas(db)).map((c) => c.nombre)).toEqual([
      "Caja 1",
      "Caja 2",
      "Caja 3",
    ]);
  });

  it("queda el historial de por dónde anduvo cada turno", async () => {
    const h1 = await trasladosDeTurno(db, t1);
    expect(h1.map((h) => [h.desde, h.hacia, h.intercambio])).toEqual([
      ["Caja 1", "Caja 3", false],
      ["Caja 3", "Caja 2", true],
    ]);
    const h2 = await trasladosDeTurno(db, t2);
    expect(h2.map((h) => [h.desde, h.hacia, h.quien])).toEqual([
      ["Caja 2", "Caja 3", "Mayra Andrade"],
    ]);
  });

  it("no se muda a la misma caja ni a una pausada", async () => {
    await expect(
      mudarTurno(db, { usuarioId: mayra, haciaCajaId: c2 }),
    ).rejects.toThrow(/Ya estás en Caja 2/);
    await db.update(t.caja).set({ activa: false }).where(eq(t.caja.id, c1));
    await expect(
      mudarTurno(db, { usuarioId: mayra, haciaCajaId: c1 }),
    ).rejects.toThrow(/pausada/);
    await db.update(t.caja).set({ activa: true }).where(eq(t.caja.id, c1));
  });
});
