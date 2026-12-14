import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  crearPedidoWeb,
  normalizarTelefono,
  pedidosWebPendientes,
  rechazarPedidoWeb,
  seguimientoPedidoWeb,
} from "./pedidos-web";
import { cobrarPedido, type PagoPedido } from "./ventas";

describe("teléfono del pedido web", () => {
  it("deja solo dígitos y el + inicial; rechaza lo que no es teléfono", () => {
    expect(normalizarTelefono("099 123 4567")).toBe("0991234567");
    expect(normalizarTelefono("+593 99-123-4567")).toBe("+593991234567");
    expect(normalizarTelefono("12345")).toBeNull();
    expect(normalizarTelefono("hola")).toBeNull();
  });
});

describe("pedidos desde el sitio", () => {
  let db: Db;
  let cerrar: () => void;
  let cajero: string;
  let copa: number;
  const datos = {
    entrega: "retiro" as const,
    metodoPago: "tarjeta" as const,
    programadaPara: null,
    nombre: "Ana Pérez",
    telefono: "0991234567",
  };

  beforeAll(async () => {
    ({ db, cerrar } = await crearDbDePrueba());
    await cargarSemilla(db);
    cajero = (await db.query.usuario.findFirst({
      where: eq(t.usuario.role, "cajero"),
    }))!.id;
    copa = (await db.query.producto.findFirst({
      where: eq(t.producto.slug, "copa-tropical"),
    }))!.id;
  });
  afterAll(() => cerrar());

  it("guarda el pedido con el precio de la base, sin venta ni stock", async () => {
    const ventas = await db.$count(t.venta);
    const movimientos = await db.$count(t.movimientoInventario);
    const p = await crearPedidoWeb(db, {
      ...datos,
      lineas: [{ productoId: copa, cantidad: 2 }],
    });
    expect(p.clave).toMatch(/^[\w-]{16}$/);
    const [fila] = await db
      .select()
      .from(t.pedidoWeb)
      .where(eq(t.pedidoWeb.id, p.id));
    const precio = (await db.query.producto.findFirst({
      where: eq(t.producto.id, copa),
    }))!.precioCentavos;
    expect(fila.totalCentavos).toBe(precio * 2);
    expect(fila.estado).toBe("recibido");
    expect(await db.$count(t.venta)).toBe(ventas);
    expect(await db.$count(t.movimientoInventario)).toBe(movimientos);
    expect((await seguimientoPedidoWeb(db, p.clave))?.paso).toBe("recibido");
  });

  it("pide nombre, teléfono y, a domicilio, la dirección", async () => {
    const lineas = [{ productoId: copa, cantidad: 1 }];
    await expect(
      crearPedidoWeb(db, { ...datos, nombre: " ", lineas }),
    ).rejects.toThrow(/nombre/);
    await expect(
      crearPedidoWeb(db, { ...datos, telefono: "123", lineas }),
    ).rejects.toThrow(/teléfono/);
    await expect(
      crearPedidoWeb(db, { ...datos, entrega: "domicilio", lineas }),
    ).rejects.toThrow(/dirección/);
    await expect(
      crearPedidoWeb(db, {
        ...datos,
        lineas: [{ productoId: 999_999, cantidad: 1 }],
      }),
    ).rejects.toThrow(/ya no está en la carta/);
  });

  it("frena muchos pedidos seguidos del mismo teléfono", async () => {
    const otro = { ...datos, telefono: "0980000000" };
    const lineas = [{ productoId: copa, cantidad: 1 }];
    for (let i = 0; i < 3; i++) await crearPedidoWeb(db, { ...otro, lineas });
    await expect(crearPedidoWeb(db, { ...otro, lineas })).rejects.toThrow(
      /esperando/,
    );
  });

  it("al cobrarlo en caja queda unido a su venta; no se cobra dos veces", async () => {
    const p = await crearPedidoWeb(db, {
      ...datos,
      telefono: "0970000000",
      lineas: [{ productoId: copa, cantidad: 1 }],
    });
    const cobrarCon = (pago: PagoPedido) =>
      cobrarPedido(db, {
        pedidoRef: crypto.randomUUID(),
        usuarioId: cajero,
        cliente: { tipo: "consumidor_final" },
        lineas: [{ productoId: copa, cantidad: 1 }],
        pago,
        entrega: "retiro",
        pedidoWebId: p.id,
      });
    // En efectivo no: la web solo acepta tarjeta o transferencia,
    // y el intento no deja venta ni cambia el pedido.
    const ventasAntes = await db.$count(t.venta);
    await expect(
      cobrarCon({ metodo: "efectivo", recibidoCentavos: 2000 }),
    ).rejects.toThrow(/tarjeta o transferencia/);
    expect(await db.$count(t.venta)).toBe(ventasAntes);
    const [sinCobrar] = await db
      .select()
      .from(t.pedidoWeb)
      .where(eq(t.pedidoWeb.id, p.id));
    expect(sinCobrar.ventaId).toBeNull();
    const cobrar = () =>
      cobrarCon({ metodo: "tarjeta", resultado: "aprobada" });
    const r = await cobrar();
    if (!r.aprobado) throw new Error(r.motivo);
    const [fila] = await db
      .select()
      .from(t.pedidoWeb)
      .where(eq(t.pedidoWeb.id, p.id));
    expect(fila).toMatchObject({ estado: "cobrado", ventaId: r.ventaId });
    expect((await seguimientoPedidoWeb(db, p.clave))?.paso).toBe("preparando");
    expect((await pedidosWebPendientes(db)).some((x) => x.id === p.id)).toBe(
      false,
    );

    // Otra caja con el mismo pedido: falla y no crea una segunda venta.
    const ventas = await db.$count(t.venta);
    await expect(cobrar()).rejects.toThrow(/otra caja/);
    expect(await db.$count(t.venta)).toBe(ventas);
  });

  it("rechazado lleva motivo y el cliente lo ve", async () => {
    const p = await crearPedidoWeb(db, {
      ...datos,
      telefono: "0960000000",
      lineas: [{ productoId: copa, cantidad: 1 }],
    });
    await expect(rechazarPedidoWeb(db, p.id, "  ", cajero)).rejects.toThrow(
      /motivo/,
    );
    await rechazarPedidoWeb(db, p.id, "Hoy no hay mango", cajero);
    const s = await seguimientoPedidoWeb(db, p.clave);
    expect(s).toMatchObject({
      paso: "rechazado",
      motivoRechazo: "Hoy no hay mango",
    });
    await expect(
      rechazarPedidoWeb(db, p.id, "otra vez", cajero),
    ).rejects.toThrow(/ya se atendió/);
  });

  it("una clave mal formada o ajena no muestra nada", async () => {
    expect(await seguimientoPedidoWeb(db, "../../x")).toBeNull();
    expect(await seguimientoPedidoWeb(db, "AAAAAAAAAAAAAAAA")).toBeNull();
  });
});

describe("ingredientes quitados desde el sitio", () => {
  let db: Db;
  let cerrar: () => void;
  beforeAll(async () => {
    ({ db, cerrar } = await crearDbDePrueba());
    await cargarSemilla(db);
  });
  afterAll(() => cerrar());

  it("guarda lo quitado con su nombre; ignora lo ajeno y no deja quitar todo", async () => {
    const copa = (await db.query.producto.findFirst({
      where: eq(t.producto.slug, "copa-tropical"),
    }))!.id;
    const receta = await db
      .select({ id: t.receta.insumoId })
      .from(t.receta)
      .where(eq(t.receta.productoId, copa));
    expect(receta.length).toBeGreaterThan(1);
    const datos = {
      entrega: "retiro" as const,
      metodoPago: "transferencia" as const,
      programadaPara: null,
      nombre: "Ana",
      telefono: "0951112222",
    };
    const p = await crearPedidoWeb(db, {
      ...datos,
      lineas: [{ productoId: copa, cantidad: 1, sin: [receta[0].id, 999_999] }],
    });
    const [fila] = await db
      .select()
      .from(t.pedidoWeb)
      .where(eq(t.pedidoWeb.id, p.id));
    expect(fila.lineas[0].sin).toEqual([receta[0].id]);
    expect(fila.lineas[0].sinNombres).toHaveLength(1);
    await expect(
      crearPedidoWeb(db, {
        ...datos,
        telefono: "0951113333",
        lineas: [
          { productoId: copa, cantidad: 1, sin: receta.map((r) => r.id) },
        ],
      }),
    ).rejects.toThrow(/al menos uno/);
  });
});
