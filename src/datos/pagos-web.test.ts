import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { abrirTurno } from "./cajas";
import {
  aprobarTransferenciaWeb,
  enviarPedidoWebConTransferencia,
  pagarPedidoWebConTarjeta,
  USUARIO_SITIO,
} from "./pagos-web";
import { pedidosWebPendientes, seguimientoPedidoWeb } from "./pedidos-web";

let db: Db;
let cerrar: () => void;
let cajero: string;
let copa: number;
let caja1: number;

const datos = (telefono: string) => ({
  entrega: "retiro" as const,
  // Mañana a las 15:00 (Ecuador): la orden queda programada.
  programadaPara: Date.now() + 24 * 3600_000,
  nombre: "Ana Pérez",
  telefono,
});

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  const u = await db.query.usuario.findFirst({
    where: eq(t.usuario.role, "cajero"),
  });
  const p = await db.query.producto.findFirst({
    where: eq(t.producto.slug, "copa-tropical"),
  });
  const c = await db.query.caja.findFirst();
  if (!u || !p || !c) throw new Error("Falta la semilla");
  cajero = u.id;
  copa = p.id;
  caja1 = c.id;
});
afterAll(() => cerrar());

describe("pago con tarjeta desde el sitio", () => {
  it("aprobado: venta registrada y directo a preparación, sin bandeja", async () => {
    const r = await pagarPedidoWebConTarjeta(
      db,
      { ...datos("0991110001"), lineas: [{ productoId: copa, cantidad: 2 }] },
      "aprobada",
    );
    if (!r.ok) throw new Error(r.mensaje);
    const s = await seguimientoPedidoWeb(db, r.clave);
    expect(s?.paso).toBe("preparando");
    expect(s?.aPagarCentavos).toBe(r.totalCentavos);
    const [fila] = await db
      .select()
      .from(t.pedidoWeb)
      .where(eq(t.pedidoWeb.clave, r.clave));
    expect(fila.estado).toBe("cobrado");
    const [v] = await db
      .select()
      .from(t.venta)
      .where(eq(t.venta.id, fila.ventaId ?? 0));
    expect(v.usuarioId).toBe(USUARIO_SITIO);
    const [o] = await db
      .select()
      .from(t.ordenPreparacion)
      .where(eq(t.ordenPreparacion.ventaId, v.id));
    expect(o.programadaPara).not.toBeNull();
    expect(await pedidosWebPendientes(db)).toHaveLength(0);
  });

  it("rechazado por el banco: no queda ningún pedido", async () => {
    const antes = await db.$count(t.pedidoWeb);
    const r = await pagarPedidoWebConTarjeta(
      db,
      { ...datos("0991110002"), lineas: [{ productoId: copa, cantidad: 1 }] },
      "fondos",
    );
    expect(r).toMatchObject({ ok: false });
    expect(await db.$count(t.pedidoWeb)).toBe(antes);
  });
});

describe("pago por transferencia", () => {
  it("espera en la bandeja con su comprobante y el cajero la aprueba", async () => {
    await expect(
      enviarPedidoWebConTransferencia(db, {
        ...datos("0991110003"),
        lineas: [{ productoId: copa, cantidad: 1 }],
      }),
    ).rejects.toThrow(/comprobante/);
    const p = await enviarPedidoWebConTransferencia(db, {
      ...datos("0991110003"),
      lineas: [{ productoId: copa, cantidad: 1 }],
      comprobanteUrl: "https://ejemplo.invalid/subidas/comprobantes/x.jpg",
    });
    const [pend] = await pedidosWebPendientes(db);
    expect(pend.id).toBe(p.id);
    expect(pend.comprobanteUrl).toContain("comprobantes");
    expect(pend.aPagarCentavos).toBeGreaterThan(pend.totalCentavos);

    const turno = await abrirTurno(db, {
      cajaId: caja1,
      fondoCentavos: 2000,
      usuarioId: cajero,
    });
    const r = await aprobarTransferenciaWeb(db, p.id, cajero, turno);
    expect(r.totales.totalCentavos).toBe(pend.aPagarCentavos);
    expect((await seguimientoPedidoWeb(db, p.clave))?.paso).toBe("preparando");
    expect(await pedidosWebPendientes(db)).toHaveLength(0);
    // Otra caja no puede aprobarlo otra vez.
    await expect(
      aprobarTransferenciaWeb(db, p.id, cajero, turno),
    ).rejects.toThrow(/ya se atendió/);
  });
});
