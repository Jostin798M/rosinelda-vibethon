import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  abrirCuenta,
  agregarRonda,
  cambiarDeMesa,
  cerrarCuentaVacia,
  cobrarMesa,
  crearMesa,
  cuentaDeMesa,
  dividirMesa,
  editarMesa,
  listarMesas,
  mesasParaOrganizar,
  nombreDeParte,
  quitarDeCuenta,
  quitarMesa,
  repartirCapacidad,
  unirMesa,
  volverAUsarMesa,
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
    await quitarDeCuenta(db, cono1, "Mayra");
    expect((await cuentaDeMesa(db, mesa1))?.cuenta?.totales.totalCentavos).toBe(
      1639,
    );
    // Lo que ya se pidió no se quita sin que administración se entere.
    const [quitado] = await db
      .select({ titulo: t.aviso.titulo })
      .from(t.aviso)
      .where(eq(t.aviso.tipo, "quitado"));
    expect(quitado?.titulo).toMatch(/^Mayra quitó 1 × .+ de /);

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

const idDe = async (nombre: string) =>
  hay(
    await db.query.mesa.findFirst({ where: eq(t.mesa.nombre, nombre) }),
    nombre,
  ).id;

describe("cambio de mesa", () => {
  it("a una mesa libre se mueve la cuenta; a una ocupada se juntan", async () => {
    const [m2, m3, m4] = [
      await idDe("Mesa 2"),
      await idDe("Mesa 3"),
      await idDe("Mesa 4"),
    ];
    const a = await abrirCuenta(db, m2, mesero);
    await agregarRonda(db, a, [{ productoId: copa, cantidad: 1 }], mesero);
    expect(await cambiarDeMesa(db, a, m3)).toEqual({
      mesaId: m3,
      juntadas: false,
    });
    expect((await cuentaDeMesa(db, m2))?.cuenta).toBeNull();
    expect((await cuentaDeMesa(db, m3))?.cuenta?.id).toBe(a);

    const b = await abrirCuenta(db, m4, mesero);
    await agregarRonda(db, b, [{ productoId: cono, cantidad: 2 }], mesero);
    expect(await cambiarDeMesa(db, b, m3)).toEqual({
      mesaId: m3,
      juntadas: true,
    });
    const juntas = await cuentaDeMesa(db, m3);
    expect(
      juntas?.cuenta?.rondas
        .flatMap((r) => r.items.map((i) => i.nombre))
        .sort(),
    ).toEqual(["Cono", "Copa Tropical"]);
    expect((await cuentaDeMesa(db, m4))?.cuenta).toBeNull();
    await expect(cambiarDeMesa(db, b, m2)).rejects.toThrow(
      /ya se cobró o se cerró/,
    );
  });
});

describe("administración de mesas", () => {
  it("crear, renombrar, validar y quitar", async () => {
    const id = await crearMesa(db, { nombre: "  Patio   1 ", capacidad: 4 });
    expect(
      (await db.query.mesa.findFirst({ where: eq(t.mesa.id, id) }))?.nombre,
    ).toBe("Patio 1");
    await expect(
      crearMesa(db, { nombre: "Patio 1", capacidad: 2 }),
    ).rejects.toThrow(/Ya hay una mesa/);
    await expect(
      crearMesa(db, { nombre: "Patio 2", capacidad: 0 }),
    ).rejects.toThrow(/de 1 a 40/);
    await editarMesa(db, id, { nombre: "Patio grande", capacidad: 10 });
    await quitarMesa(db, id);
    expect(
      (await mesasParaOrganizar(db)).quitadas.map((m) => m.nombre),
    ).toContain("Patio grande");
    await volverAUsarMesa(db, id);
    expect(
      (await listarMesas(db)).some((m) => m.nombre === "Patio grande"),
    ).toBe(true);
  });

  it("no se quita una mesa con cuenta abierta", async () => {
    const m5 = await idDe("Mesa 5");
    const p = await abrirCuenta(db, m5, mesero);
    await expect(quitarMesa(db, m5)).rejects.toThrow(/cuenta abierta/);
    await cerrarCuentaVacia(db, p);
  });

  it("divide una mesa de 8 en dos de 4 y la vuelve a unir", async () => {
    expect(repartirCapacidad(8, 2)).toEqual([4, 4]);
    expect(repartirCapacidad(7, 3)).toEqual([3, 2, 2]);
    expect(nombreDeParte("Mesa 7", 0)).toBe("Mesa 7A");
    expect(nombreDeParte("Barra", 1)).toBe("Barra B");

    const m7 = await idDe("Mesa 7");
    await dividirMesa(db, m7, 2);
    let lista = await listarMesas(db);
    expect(lista.some((m) => m.nombre === "Mesa 7")).toBe(false);
    expect(
      lista
        .filter((m) => m.nombre.startsWith("Mesa 7"))
        .map((m) => [m.nombre, m.capacidad, m.esParte]),
    ).toEqual([
      ["Mesa 7A", 4, true],
      ["Mesa 7B", 4, true],
    ]);

    // Con una parte ocupada no se puede unir.
    const a = await abrirCuenta(db, await idDe("Mesa 7A"), mesero);
    expect((await mesasParaOrganizar(db)).divididas[0]).toMatchObject({
      nombre: "Mesa 7",
      sePuedeUnir: false,
    });
    await expect(unirMesa(db, m7)).rejects.toThrow(/cuenta abierta/);
    await cerrarCuentaVacia(db, a);

    await unirMesa(db, m7);
    lista = await listarMesas(db);
    expect(lista.find((m) => m.nombre === "Mesa 7")).toMatchObject({
      capacidad: 8,
      esParte: false,
    });
    expect(lista.some((m) => m.nombre === "Mesa 7A")).toBe(false);

    // Volver a dividir reutiliza las mismas partes (y su historial).
    await dividirMesa(db, m7, 2);
    expect(await db.$count(t.mesa, eq(t.mesa.padreId, m7))).toBe(2);
    await unirMesa(db, m7);
    await expect(dividirMesa(db, await idDe("Mesa 5"), 2)).rejects.toThrow(
      /no alcanza/,
    );
  });
});
