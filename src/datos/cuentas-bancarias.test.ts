import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { crearDbDePrueba } from "@/db/prueba";
import { textoDeCuenta } from "@/lib/bancos";
import {
  actualizarCuenta,
  crearCuenta,
  esquemaCuenta,
  listarCuentas,
  quitarCuenta,
} from "./cuentas-bancarias";

const formulario = (cambios: Record<string, string> = {}) => ({
  banco: "pichincha",
  tipo: "ahorros",
  numero: "2200 1234 56",
  titular: "Rosinelda Cía. Ltda.",
  identificacion: "1099999999001",
  correo: "",
  activa: "on",
  ...cambios,
});

let db: Db;
let cerrar: () => void;
beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
});
afterAll(() => cerrar());

describe("cuentas bancarias", () => {
  it("valida y limpia lo escrito", () => {
    const ok = esquemaCuenta.parse(formulario());
    expect(ok).toMatchObject({
      numero: "2200123456",
      correo: null,
      activa: true,
    });
    const r = esquemaCuenta.safeParse(
      formulario({
        banco: "x",
        numero: "12",
        identificacion: "123",
        activa: "",
      }),
    );
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path[0])).toEqual([
      "banco",
      "numero",
      "identificacion",
    ]);
  });

  it("crea, edita, pausa y quita; caja ve solo las activas", async () => {
    const a = await crearCuenta(db, esquemaCuenta.parse(formulario()));
    const b = await crearCuenta(
      db,
      esquemaCuenta.parse(
        formulario({ banco: "guayaquil", tipo: "corriente" }),
      ),
    );
    expect((await listarCuentas(db)).map((c) => c.id)).toEqual([a, b]);

    await actualizarCuenta(
      db,
      b,
      esquemaCuenta.parse(formulario({ banco: "guayaquil", activa: "" })),
    );
    expect(
      (await listarCuentas(db, { soloActivas: true })).map((c) => c.id),
    ).toEqual([a]);

    await quitarCuenta(db, a);
    expect((await listarCuentas(db)).map((c) => c.id)).toEqual([b]);
    await expect(
      actualizarCuenta(db, a, esquemaCuenta.parse(formulario())),
    ).rejects.toThrow(/ya no existe/);
  });

  it("texto para copiar al cliente", () => {
    expect(
      textoDeCuenta({
        ...esquemaCuenta.parse(formulario({ correo: "pagos@rosinelda.test" })),
        tipo: "ahorros",
      }),
    ).toBe(
      "Banco Pichincha\nCuenta de ahorros: 2200123456\nTitular: Rosinelda Cía. Ltda.\nC.I./RUC: 1099999999001\nCorreo: pagos@rosinelda.test",
    );
  });
});
