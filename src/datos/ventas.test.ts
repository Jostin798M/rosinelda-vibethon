import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import {
  cambiarActivaPromocion,
  crearPromocion,
  esquemaPromocion,
} from "./promociones";
import {
  anularVenta,
  cobrarPedido,
  componerNotas,
  facturasParaExportar,
  inicioDePeriodo,
  listarFacturas,
  numeroDeFactura,
} from "./ventas";

let db: Db;
let cerrar: () => void;
let cajero: string;
let copa: number;
let barquillos: number;

const stock = async (id: number) =>
  (
    await db
      .select({ s: t.insumo.stockActual })
      .from(t.insumo)
      .where(eq(t.insumo.id, id))
  )[0].s;
const contar = async () => ({
  ventas: await db.$count(t.venta),
  facturas: await db.$count(t.factura),
  secuencia: (await db.select().from(t.secuencia))[0].valor,
});

/** Primer resultado o falla la prueba con un mensaje claro. */
function hay<T>(valor: T | undefined, que: string): T {
  if (valor === undefined) throw new Error(`Falta ${que} en el seed.`);
  return valor;
}

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  cajero = hay(
    await db.query.usuario.findFirst({ where: eq(t.usuario.role, "cajero") }),
    "cajero",
  ).id;
  copa = hay(
    await db.query.producto.findFirst({
      where: eq(t.producto.slug, "copa-tropical"),
    }),
    "Copa Tropical",
  ).id;
  barquillos = hay(
    await db.query.insumo.findFirst({
      where: eq(t.insumo.nombre, "Barquillos"),
    }),
    "Barquillos",
  ).id;
});
afterAll(() => cerrar());

const base = () => ({
  pedidoRef: crypto.randomUUID(),
  usuarioId: cajero,
  cliente: { tipo: "consumidor_final" as const },
});

describe("cobrar un pedido", () => {
  it("efectivo: venta, factura, vuelto y stock en una sola operación", async () => {
    const antes = await stock(barquillos);
    const r = await cobrarPedido(db, {
      ...base(),
      lineas: [
        { productoId: copa, cantidad: 1 },
        { productoId: copa, cantidad: 1 },
      ],
      pago: { metodo: "efectivo", recibidoCentavos: 2000 },
    });
    if (!r.aprobado) throw new Error(r.motivo);
    // 2 × $4,75 = $9,50 + IVA 15 % ($1,425 → $1,43) = $10,93
    expect(r.totales).toMatchObject({
      subtotalCentavos: 950,
      ivaCentavos: 143,
      totalCentavos: 1093,
    });
    expect(r.vueltoCentavos).toBe(907);
    expect(r.numeroFactura).toBe(1);
    expect(await stock(barquillos)).toBe(antes - 4);
    const detalle = await db
      .select()
      .from(t.ventaDetalle)
      .where(eq(t.ventaDetalle.ventaId, r.ventaId));
    expect(detalle).toHaveLength(1); // las líneas repetidas se juntan
    expect(detalle[0]).toMatchObject({
      cantidad: 2,
      nombreProducto: "Copa Tropical",
    });
  });

  it("repetir el mismo pedido no duplica la venta", async () => {
    const pedido = {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 1 }],
      pago: { metodo: "efectivo" as const, recibidoCentavos: 1000 },
    };
    const a = await cobrarPedido(db, pedido);
    const antes = await contar();
    const b = await cobrarPedido(db, pedido);
    expect(b).toMatchObject({ aprobado: true, repetido: true });
    expect(a.aprobado && b.aprobado && a.ventaId === b.ventaId).toBe(true);
    expect(await contar()).toEqual(antes);
  });

  it("tarjeta rechazada: guarda el intento sin venta; el reintento aprobado lo enlaza", async () => {
    const pedido = { ...base(), lineas: [{ productoId: copa, cantidad: 1 }] };
    const antes = await contar();
    const r = await cobrarPedido(db, {
      ...pedido,
      pago: { metodo: "tarjeta", resultado: "fondos" },
    });
    expect(r).toEqual({ aprobado: false, motivo: "Fondos insuficientes." });
    expect(await contar()).toEqual(antes);

    const ok = await cobrarPedido(db, {
      ...pedido,
      pago: { metodo: "tarjeta", resultado: "aprobada" },
    });
    if (!ok.aprobado) throw new Error(ok.motivo);
    const pagos = await db
      .select()
      .from(t.pago)
      .where(eq(t.pago.pedidoRef, pedido.pedidoRef));
    // No se guarda ningún dato de la tarjeta: solo la autorización.
    expect(
      pagos.map((p) => [
        p.estado,
        p.ventaId,
        p.tarjetaUltimos4,
        /^\d{6}$/.test(p.referencia ?? ""),
      ]),
    ).toEqual([
      ["rechazado", ok.ventaId, null, false],
      ["aprobado", ok.ventaId, null, true],
    ]);
  });

  it("sin stock suficiente no queda nada a medias", async () => {
    const antes = await contar();
    const stockAntes = await stock(barquillos);
    await expect(
      cobrarPedido(db, {
        ...base(),
        lineas: [{ productoId: copa, cantidad: 500 }],
        pago: {
          metodo: "transferencia",
          comprobanteUrl: "https://blob.test/c1.webp",
        },
      }),
    ).rejects.toThrow(/No hay suficiente/);
    expect(await contar()).toEqual(antes);
    expect(await stock(barquillos)).toBe(stockAntes);
  });

  it("sin los ingredientes que el cliente no quiere: no se descuentan", async () => {
    const antes = await stock(barquillos);
    const r = await cobrarPedido(db, {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 1, sin: [barquillos] }],
      pago: { metodo: "efectivo", recibidoCentavos: 10_000 },
    });
    if (!r.aprobado) throw new Error("debía aprobarse");
    expect(await stock(barquillos)).toBe(antes);
    const v = await db.query.venta.findFirst({
      where: eq(t.venta.id, r.ventaId),
    });
    expect(v?.notas).toBe("Copa Tropical: sin barquillos");
  });

  it("con faltantes aceptados: descuenta lo que hay y anota lo que faltó", async () => {
    // Quedan barquillos para una sola copa (lleva 2).
    await db
      .update(t.insumo)
      .set({ stockActual: 3 })
      .where(eq(t.insumo.id, barquillos));
    await expect(
      cobrarPedido(db, {
        ...base(),
        lineas: [{ productoId: copa, cantidad: 2 }],
        pago: { metodo: "efectivo", recibidoCentavos: 10_000 },
      }),
    ).rejects.toThrow(/No hay suficiente barquillos/);
    const r = await cobrarPedido(db, {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 2 }],
      pago: { metodo: "efectivo", recibidoCentavos: 10_000 },
      conFaltantes: true,
    });
    if (!r.aprobado) throw new Error("debía aprobarse");
    // La primera copa lleva sus 2; a la segunda ya no le alcanza (queda 1).
    expect(await stock(barquillos)).toBe(1);
    const v = await db.query.venta.findFirst({
      where: eq(t.venta.id, r.ventaId),
    });
    expect(v?.notas).toBe(
      "No había en bodega: Copa Tropical (1 sin barquillos)",
    );
    // Al anular vuelve solo lo que de verdad salió.
    await anularVenta(db, r.ventaId, "Prueba de faltantes", cajero);
    expect(await stock(barquillos)).toBe(3);
    await db
      .update(t.insumo)
      .set({ stockActual: 200 })
      .where(eq(t.insumo.id, barquillos));
  });

  it("sin un ingrediente básico (el helado) no se vende, aunque haya lo demás", async () => {
    const mango = hay(
      await db.query.insumo.findFirst({
        where: eq(t.insumo.nombre, "Helado de mango"),
      }),
      "Helado de mango",
    );
    await db
      .update(t.insumo)
      .set({ stockActual: 0 })
      .where(eq(t.insumo.id, mango.id));
    await expect(
      cobrarPedido(db, {
        ...base(),
        lineas: [{ productoId: copa, cantidad: 1 }],
        pago: { metodo: "efectivo", recibidoCentavos: 10_000 },
        conFaltantes: true,
      }),
    ).rejects.toThrow(/falta un ingrediente básico/);
    await db
      .update(t.insumo)
      .set({ stockActual: mango.stockActual })
      .where(eq(t.insumo.id, mango.id));
  });

  it("rechaza efectivo insuficiente y datos de factura inválidos", async () => {
    const antes = await contar();
    const stockAntes = await stock(barquillos);
    await expect(
      cobrarPedido(db, {
        ...base(),
        lineas: [{ productoId: copa, cantidad: 1 }],
        pago: { metodo: "efectivo", recibidoCentavos: 100 },
      }),
    ).rejects.toThrow(/Faltan \$/);
    await expect(
      cobrarPedido(db, {
        ...base(),
        cliente: {
          tipo: "cedula",
          identificacion: "1710034066",
          nombre: "Ana",
        },
        lineas: [{ productoId: copa, cantidad: 1 }],
        pago: { metodo: "efectivo", recibidoCentavos: 1000 },
      }),
    ).rejects.toThrow(/cédula no es válido/);
    // Ninguno de los dos deja venta, factura ni número de factura gastado.
    expect(await contar()).toEqual(antes);
    expect(await stock(barquillos)).toBe(stockAntes);
  });

  it("factura a nombre de un cliente con cédula", async () => {
    const r = await cobrarPedido(db, {
      ...base(),
      cliente: {
        tipo: "cedula",
        identificacion: "1710034065",
        nombre: "Ana Pérez",
        correo: "ana@correo.test",
      },
      lineas: [{ productoId: copa, cantidad: 1 }],
      pago: {
        metodo: "transferencia",
        comprobanteUrl: "https://blob.test/c2.webp",
      },
    });
    if (!r.aprobado) throw new Error(r.motivo);
    const f = await db.query.factura.findFirst({
      where: eq(t.factura.id, r.facturaId),
    });
    expect(f).toMatchObject({
      clienteIdentificacion: "1710034065",
      clienteNombre: "Ana Pérez",
      formaPago: "transferencia",
    });
  });
});

describe("promociones al cobrar", () => {
  it("el servidor aplica la promoción vigente y la guarda en el detalle", async () => {
    const hoy = new Date(Date.now() - 5 * 3_600_000).toISOString().slice(0, 10);
    const id = await crearPromocion(
      db,
      esquemaPromocion.parse({
        titulo: "Tropical a $4",
        etiqueta: "",
        descripcion: "",
        aplicaA: "producto",
        productoId: String(copa),
        tipo: "precio",
        precio: "4",
        inicia: hoy,
        activa: "on",
      }),
    );
    const r = await cobrarPedido(db, {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 2 }],
      pago: { metodo: "efectivo", recibidoCentavos: 2000 },
    });
    if (!r.aprobado) throw new Error(r.motivo);
    // 2 × $4,00 = $8,00 + IVA 15 % = $9,20
    expect(r.totales.totalCentavos).toBe(920);
    const [d] = await db
      .select()
      .from(t.ventaDetalle)
      .where(eq(t.ventaDetalle.ventaId, r.ventaId));
    expect(d).toMatchObject({
      precioUnitarioCentavos: 400,
      precioNormalCentavos: 475,
      promocionTitulo: "Tropical a $4",
    });

    // Pausada ya no se aplica.
    await cambiarActivaPromocion(db, id, false);
    const r2 = await cobrarPedido(db, {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 1 }],
      pago: { metodo: "efectivo", recibidoCentavos: 2000 },
    });
    if (!r2.aprobado) throw new Error(r2.motivo);
    expect(r2.totales.subtotalCentavos).toBe(475);
  });

  it("no deja un precio de promoción mayor o igual al normal", async () => {
    await expect(
      crearPromocion(
        db,
        esquemaPromocion.parse({
          titulo: "Más cara",
          etiqueta: "",
          descripcion: "",
          aplicaA: "producto",
          productoId: String(copa),
          tipo: "precio",
          precio: "4,75",
          inicia: "2026-12-01",
          activa: "on",
        }),
      ),
    ).rejects.toThrow(/menor que el normal/);
  });

  it("valida el formulario", () => {
    const r = esquemaPromocion.safeParse({
      titulo: "Fruta",
      etiqueta: "",
      descripcion: "",
      aplicaA: "categoria",
      categoriaId: "3",
      tipo: "precio",
      precio: "2",
      inicia: "2026-12-10",
      termina: "2026-12-01",
    });
    expect(r.error?.issues.map((i) => i.path[0])).toEqual(["tipo"]);
    const ok = esquemaPromocion.parse({
      titulo: "Fruta −10 %",
      etiqueta: "",
      descripcion: "",
      aplicaA: "categoria",
      categoriaId: "3",
      tipo: "porcentaje",
      porcentaje: "10",
      dias: "6,0",
      inicia: "2026-12-10",
      termina: "2026-12-12",
      activa: "on",
    });
    expect(ok).toMatchObject({
      descuentoBp: 1000,
      dias: "0,6",
      productoId: null,
      categoriaId: 3,
      // Hasta el final del 12 en Ecuador.
      terminaEn: new Date("2026-12-13T05:00:00.000Z"),
    });
  });
});

describe("anular una venta", () => {
  it("anula la factura y devuelve los insumos a la bodega", async () => {
    const antes = await stock(barquillos);
    const r = await cobrarPedido(db, {
      ...base(),
      lineas: [{ productoId: copa, cantidad: 3 }],
      pago: { metodo: "efectivo", recibidoCentavos: 5000 },
    });
    if (!r.aprobado) throw new Error(r.motivo);
    expect(await stock(barquillos)).toBe(antes - 6);

    await expect(anularVenta(db, r.ventaId, "", cajero)).rejects.toThrow(
      /motivo/,
    );
    await anularVenta(db, r.ventaId, "Cliente cambió de opinión", cajero);
    expect(await stock(barquillos)).toBe(antes);
    const f = await db.query.factura.findFirst({
      where: eq(t.factura.id, r.facturaId),
    });
    expect(f).toMatchObject({
      estado: "anulada",
      motivoAnulacion: "Cliente cambió de opinión",
    });
    await expect(
      anularVenta(db, r.ventaId, "Otra vez", cajero),
    ).rejects.toThrow(/ya estaba anulada/);
  });
});

it("número de factura con establecimiento y punto de emisión", () => {
  expect(numeroDeFactura("001", "002", 123)).toBe("001-002-000000123");
});

describe("listar facturas", () => {
  it("de la más nueva a la más antigua, con búsqueda y resumen sin anuladas", async () => {
    const { filas, resumen } = await listarFacturas(db, { periodo: "todas" });
    expect(filas.length).toBeGreaterThan(2);
    const numeros = filas.map((f) => f.numero);
    expect(numeros).toEqual([...numeros].sort((a, b) => b - a));
    const vigentes = filas.filter((f) => f.estado === "emitida");
    expect(resumen.cantidad).toBe(vigentes.length);
    expect(resumen.totalCentavos).toBe(
      vigentes.reduce((s, f) => s + f.totalCentavos, 0),
    );

    const ana = await listarFacturas(db, { periodo: "todas", texto: "ana pé" });
    expect(ana.filas.map((f) => f.clienteNombre)).toEqual(["Ana Pérez"]);
    const porNumero = await listarFacturas(db, {
      periodo: "todas",
      texto: filas[1].numeroCompleto,
    });
    expect(porNumero.filas.map((f) => f.id)).toEqual([filas[1].id]);
  });

  it("filtra por forma de pago y por estado; exporta lo mismo", async () => {
    const { filas } = await listarFacturas(db, { periodo: "todas" });
    const efectivo = await listarFacturas(db, {
      periodo: "todas",
      formaPago: "efectivo",
    });
    expect(efectivo.filas.length).toBe(
      filas.filter((f) => f.formaPago === "efectivo").length,
    );
    expect(efectivo.filas.every((f) => f.formaPago === "efectivo")).toBe(true);
    expect(efectivo.resumen.cantidad).toBe(
      filas.filter((f) => f.formaPago === "efectivo" && f.estado === "emitida")
        .length,
    );
    const anuladas = await listarFacturas(db, {
      periodo: "todas",
      estado: "anulada",
    });
    expect(anuladas.filas.length).toBeGreaterThan(0);
    expect(anuladas.filas.every((f) => f.estado === "anulada")).toBe(true);

    const exportadas = await facturasParaExportar(db, {
      periodo: "todas",
      estado: "anulada",
    });
    expect(exportadas.map((f) => f.numero).sort()).toEqual(
      anuladas.filas.map((f) => f.numero).sort(),
    );
    expect(exportadas[0]).toMatchObject({
      estado: "anulada",
      motivoAnulacion: expect.any(String),
      cobro: expect.any(String),
    });
  });

  it("los periodos empiezan a medianoche de Ecuador", () => {
    // 11 dic 2026, 03:00 en Ecuador = 08:00 UTC.
    const ahora = Date.UTC(2026, 11, 11, 8);
    expect(inicioDePeriodo("hoy", ahora)?.toISOString()).toBe(
      "2026-12-11T05:00:00.000Z",
    );
    expect(inicioDePeriodo("semana", ahora)?.toISOString()).toBe(
      "2026-12-05T05:00:00.000Z",
    );
    expect(inicioDePeriodo("todas", ahora)).toBeNull();
  });
});

describe("componerNotas", () => {
  const nombres = new Map([
    [1, "Copa Tropical"],
    [2, "Cono"],
    [3, "Bola de fresa"],
  ]);
  it("junta notas de productos, de helados armados y la general", () => {
    expect(
      componerNotas(
        [
          { productoId: 1, cantidad: 2, nota: " sin crema " },
          { productoId: 2, cantidad: 1, grupo: "a", nota: "para llevar" },
          { productoId: 3, cantidad: 2, grupo: "a" },
        ],
        nombres,
        "mesa del fondo",
      ),
    ).toBe(
      "Copa Tropical: sin crema · Helado (Cono, Bola de fresa ×2): para llevar · Pedido: mesa del fondo",
    );
  });
  it("sin notas devuelve null", () => {
    expect(
      componerNotas([{ productoId: 1, cantidad: 1, nota: "  " }], nombres, ""),
    ).toBeNull();
  });
});
