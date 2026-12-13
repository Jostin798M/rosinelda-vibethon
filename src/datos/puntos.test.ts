import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  puntosPorIdentificacion,
  saldoDePuntos,
  valorDelPremio,
} from "./puntos";
import { anularVenta, cobrarPedido, vistaDelCanje } from "./ventas";

describe("saldo de puntos", () => {
  it("cada 10 compras, un premio; el canje resta 10", () => {
    expect(saldoDePuntos(0, 0)).toEqual({ compras: 0, premios: 0, faltan: 10 });
    expect(saldoDePuntos(7, 0)).toEqual({ compras: 7, premios: 0, faltan: 3 });
    expect(saldoDePuntos(10, 0)).toEqual({
      compras: 10,
      premios: 1,
      faltan: 0,
    });
    expect(saldoDePuntos(12, 1)).toEqual({ compras: 2, premios: 0, faltan: 8 });
  });

  it("el premio es la copa o bola más cara; sin helado no hay premio", () => {
    expect(
      valorDelPremio([
        { precioUnitarioCentavos: 25, categoriaSlug: "conos" },
        { precioUnitarioCentavos: 100, categoriaSlug: "sabores" },
        { precioUnitarioCentavos: 475, categoriaSlug: "copas" },
        { precioUnitarioCentavos: 900, categoriaSlug: "dulces" },
      ]),
    ).toBe(475);
    expect(
      valorDelPremio([
        { precioUnitarioCentavos: 150, categoriaSlug: "bebidas" },
      ]),
    ).toBeNull();
  });
});

describe("canjear el helado gratis", () => {
  let db: Db;
  let cerrar: () => void;
  let cajero: string;
  let copa: number;
  let cafe: number;
  const cedula = "1002345674";
  const cliente = {
    tipo: "cedula" as const,
    identificacion: cedula,
    nombre: "Cliente Frecuente",
  };
  const comprar = (productoId: number, canjear = false) =>
    cobrarPedido(db, {
      pedidoRef: crypto.randomUUID(),
      usuarioId: cajero,
      cliente,
      lineas: [{ productoId, cantidad: 1 }],
      pago: { metodo: "efectivo", recibidoCentavos: 5000 },
      canjear,
    });

  beforeAll(async () => {
    ({ db, cerrar } = await crearDbDePrueba());
    await cargarSemilla(db);
    cajero = (await db.query.usuario.findFirst({
      where: eq(t.usuario.role, "cajero"),
    }))!.id;
    copa = (await db.query.producto.findFirst({
      where: eq(t.producto.slug, "copa-tropical"),
    }))!.id;
    const cat = (await db.query.categoria.findFirst({
      where: eq(t.categoria.slug, "cafeteria"),
    }))!.id;
    cafe = (await db.query.producto.findFirst({
      where: eq(t.producto.categoriaId, cat),
    }))!.id;
  });
  afterAll(() => cerrar());

  it("no se canjea antes de las 10 compras", async () => {
    for (let i = 0; i < 9; i++) await comprar(copa);
    expect(await puntosPorIdentificacion(db, cedula)).toMatchObject({
      compras: 9,
      premios: 0,
    });
    await expect(comprar(copa, true)).rejects.toThrow(/lleva 9 de 10/);
  });

  it("con 10 compras descuenta la copa; anular el canje lo devuelve", async () => {
    await comprar(copa);
    const vista = await vistaDelCanje(
      db,
      [{ productoId: copa, cantidad: 2 }],
      cedula,
    );
    expect(vista).toMatchObject({ premioCentavos: 475 });

    // Sin helado en el pedido no hay qué regalar.
    await expect(comprar(cafe, true)).rejects.toThrow(/copa o una bola/);

    const r = await comprar(copa, true);
    if (!r.aprobado) throw new Error(r.motivo);
    const v = await db.query.venta.findFirst({
      where: eq(t.venta.id, r.ventaId),
    });
    expect(v).toMatchObject({
      canjePuntos: 1,
      descuentoCentavos: 475,
      totalCentavos: 0,
    });
    expect(await puntosPorIdentificacion(db, cedula)).toMatchObject({
      compras: 0,
      premios: 0,
    });
    // Ya lo usó: no hay un segundo canje.
    await expect(comprar(copa, true)).rejects.toThrow(/lleva 0 de 10/);

    await anularVenta(db, r.ventaId, "Se equivocó de cliente", cajero);
    expect(await puntosPorIdentificacion(db, cedula)).toMatchObject({
      compras: 10,
      premios: 1,
    });
  });

  it("consumidor final no acumula ni canjea", async () => {
    await expect(
      cobrarPedido(db, {
        pedidoRef: crypto.randomUUID(),
        usuarioId: cajero,
        cliente: { tipo: "consumidor_final" },
        lineas: [{ productoId: copa, cantidad: 1 }],
        pago: { metodo: "efectivo", recibidoCentavos: 5000 },
        canjear: true,
      }),
    ).rejects.toThrow(/cédula/);
  });
});
