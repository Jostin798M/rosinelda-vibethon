import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  abrirCuenta,
  agregarRonda,
  cerrarCuentaVacia,
  cobrarMesa,
  cuentaDeMesa,
  listarMesas,
  quitarDeCuenta,
} from "./mesas";

let db: Db;
let cerrar: () => void;
let mesero: string;
let mesa1: number;
let copa: number;
let cono: number;

function hay<T>(valor: T | undefined, que: string): T {
  if (valor === undefined) throw new Error(`Falta ${que} en el seed.`);
  return valor;
}

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  mesero = hay(
    await db.query.usuario.findFirst({ where: eq(t.usuario.role, "cajero") }),
    "cajero",
  ).id;
  mesa1 = hay(
    await db.query.mesa.findFirst({ where: eq(t.mesa.nombre, "Mesa 1") }),
    "Mesa 1",
  ).id;
  copa = hay(
    await db.query.producto.findFirst({
      where: eq(t.producto.slug, "copa-tropical"),
    }),
    "copa",
  ).id;
  cono = hay(
    await db.query.producto.findFirst({ where: eq(t.producto.slug, "cono") }),
    "cono",
  ).id;
});
afterAll(() => cerrar());

describe("cuentas por mesa", () => {
  it("abre, agrega rondas, quita y cobra al final", async () => {
    const pedido = await abrirCuenta(db, mesa1, mesero);
    // Dos meseros tocan la misma mesa: se reutiliza la cuenta abierta.
    expect(await abrirCuenta(db, mesa1, mesero)).toBe(pedido);

    await agregarRonda(
      db,
      pedido,
      [{ productoId: copa, cantidad: 2, nota: "sin crema" }],
      mesero,
    );
    await new Promise((r) => setTimeout(r, 5));
    await agregarRonda(
      db,
      pedido,
      [
        { productoId: cono, cantidad: 1 },
        { productoId: copa, cantidad: 1 },
      ],
      mesero,
    );

    const c = await cuentaDeMesa(db, mesa1);
    expect(
      c?.cuenta?.rondas.map((r) => r.items.map((i) => [i.nombre, i.cantidad])),
    ).toEqual([
      [["Copa Tropical", 2]],
      [
        ["Cono", 1],
        ["Copa Tropical", 1],
      ],
    ]);
    // 3 × 4,75 + 0,25 = 14,50 + IVA 2,18 = 16,68
    expect(c?.cuenta?.totales.totalCentavos).toBe(1668);

    const lista = await listarMesas(db);
    expect(lista.find((m) => m.id === mesa1)?.cuenta).toMatchObject({
      productos: 4,
      totalCentavos: 1668,
    });
    expect(lista.filter((m) => m.cuenta === null)).toHaveLength(
      lista.length - 1,
    );

    const cono1 = c?.cuenta?.rondas[1].items[0].id ?? 0;
    await quitarDeCuenta(db, cono1);
    expect((await cuentaDeMesa(db, mesa1))?.cuenta?.totales.totalCentavos).toBe(
      1639,
    );

    await expect(cerrarCuentaVacia(db, pedido)).rejects.toThrow(
      /tiene productos/,
    );

    const r = await cobrarMesa(db, pedido, {
      pedidoRef: crypto.randomUUID(),
      usuarioId: mesero,
      cliente: { tipo: "consumidor_final" },
      pago: { metodo: "efectivo", recibidoCentavos: 2000 },
    });
    expect(r).toMatchObject({ aprobado: true, vueltoCentavos: 361 });
    const p = await db.query.pedidoMesa.findFirst({
      where: eq(t.pedidoMesa.id, pedido),
    });
    expect(p?.estado).toBe("cobrado");
    expect((await cuentaDeMesa(db, mesa1))?.cuenta).toBeNull();
    await expect(
      agregarRonda(db, pedido, [{ productoId: cono, cantidad: 1 }], mesero),
    ).rejects.toThrow(/ya se cobró/);
  });

  it("una cuenta vacía se puede cerrar sin cobrar", async () => {
    const pedido = await abrirCuenta(db, mesa1, mesero);
    await cerrarCuentaVacia(db, pedido);
    expect((await cuentaDeMesa(db, mesa1))?.cuenta).toBeNull();
  });
});
