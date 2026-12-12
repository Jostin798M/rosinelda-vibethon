import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { avisosPendientes } from "./avisos";
import {
  abrirTurno,
  cambiarActivaCaja,
  cerrarTurno,
  crearCaja,
  listarCajas,
  quitarCaja,
  registrarMovimiento,
  resumenDeTurno,
  trasladarEfectivo,
} from "./cajas";
import { anularVenta, cobrarPedido } from "./ventas";

let db: Db;
let cerrar: () => void;
let cajero: string;
let copa: number;
let caja1: number;
let caja2: number;

const cf = { tipo: "consumidor_final" } as const;

let ref = 0;
const vender = (turnoId: number, metodo: "efectivo" | "tarjeta") =>
  cobrarPedido(db, {
    pedidoRef: `caja-${++ref}`,
    usuarioId: cajero,
    lineas: [{ productoId: copa, cantidad: 1 }],
    cliente: cf,
    pago:
      metodo === "efectivo"
        ? { metodo, recibidoCentavos: 10000 }
        : { metodo, resultado: "aprobada" },
    turnoId,
  });

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  const u = await db.query.usuario.findFirst({
    where: eq(t.usuario.role, "cajero"),
  });
  cajero = u?.id ?? "";
  const p = await db.query.producto.findFirst({
    where: eq(t.producto.slug, "copa-tropical"),
  });
  copa = p?.id ?? 0;
  const cajas = await listarCajas(db);
  [caja1, caja2] = cajas.map((c) => c.id);
});
afterAll(() => cerrar());

describe("cuadre de caja", () => {
  it("la semilla trae dos cajas cerradas", async () => {
    const cajas = await listarCajas(db);
    expect(cajas.map((c) => c.nombre)).toEqual(["Caja 1", "Caja 2"]);
    expect(cajas.every((c) => c.turno === null)).toBe(true);
  });

  it("abrir dos veces la misma caja usa el mismo turno", async () => {
    const a = await abrirTurno(db, {
      cajaId: caja1,
      fondoCentavos: 2000,
      usuarioId: cajero,
    });
    const b = await abrirTurno(db, {
      cajaId: caja1,
      fondoCentavos: 5000,
      usuarioId: cajero,
    });
    expect(b).toBe(a);
  });

  it("esperado = fondo + efectivo + entradas − salidas; tarjeta y anuladas aparte", async () => {
    const turno = (await listarCajas(db)).find((c) => c.id === caja1)?.turno;
    if (!turno) throw new Error("sin turno");
    const v1 = await vender(turno.id, "efectivo");
    await vender(turno.id, "tarjeta");
    const v3 = await vender(turno.id, "efectivo");
    if (!v1.aprobado || !v3.aprobado) throw new Error("no se cobró");
    await anularVenta(db, v3.ventaId, "Prueba de anulación", cajero);
    await registrarMovimiento(db, {
      turnoId: turno.id,
      tipo: "salida",
      montoCentavos: 500,
      motivo: "Hielo",
      usuarioId: cajero,
    });
    const r = await resumenDeTurno(db, turno.id);
    const total = v1.totales.totalCentavos;
    expect(r.efectivoCentavos).toBe(total);
    expect(r.tarjetaCentavos).toBe(total);
    expect(r.anuladas).toBe(1);
    expect(r.esperadoCentavos).toBe(2000 + total - 500);
  });

  it("no deja sacar más efectivo del que hay", async () => {
    const turno = (await listarCajas(db)).find((c) => c.id === caja1)?.turno;
    await expect(
      registrarMovimiento(db, {
        turnoId: turno?.id ?? 0,
        tipo: "salida",
        montoCentavos: 999999,
        motivo: "Retiro",
        usuarioId: cajero,
      }),
    ).rejects.toThrow(/no alcanza/);
  });

  it("traslado: sale de una caja y entra a la otra", async () => {
    const desde = (await listarCajas(db)).find((c) => c.id === caja1)?.turno;
    if (!desde) throw new Error("sin turno");
    await expect(
      trasladarEfectivo(db, {
        desdeTurnoId: desde.id,
        haciaCajaId: caja2,
        montoCentavos: 1000,
        usuarioId: cajero,
      }),
    ).rejects.toThrow(/está cerrada/);
    const hacia = await abrirTurno(db, {
      cajaId: caja2,
      fondoCentavos: 0,
      usuarioId: cajero,
    });
    const antes = (await resumenDeTurno(db, desde.id)).esperadoCentavos;
    await trasladarEfectivo(db, {
      desdeTurnoId: desde.id,
      haciaCajaId: caja2,
      montoCentavos: 1000,
      usuarioId: cajero,
    });
    expect((await resumenDeTurno(db, desde.id)).esperadoCentavos).toBe(
      antes - 1000,
    );
    const r2 = await resumenDeTurno(db, hacia);
    expect(r2.esperadoCentavos).toBe(1000);
    expect(r2.movimientos[0].motivo).toBe("Traslado desde Caja 1");
  });

  it("cerrar: si no cuadra pide nota; luego no se puede cobrar en ese turno", async () => {
    const turno = (await listarCajas(db)).find((c) => c.id === caja2)?.turno;
    if (!turno) throw new Error("sin turno");
    await expect(
      cerrarTurno(db, {
        turnoId: turno.id,
        conteo: { b5: 1 },
        usuarioId: cajero,
      }),
    ).rejects.toThrow(/faltan \$5,00/);
    const r = await cerrarTurno(db, {
      turnoId: turno.id,
      conteo: { b5: 1 },
      nota: "Se pagó al heladero",
      usuarioId: cajero,
    });
    expect(r.estado).toBe("cerrado");
    expect(r.contadoCentavos).toBe(500);
    expect(r.diferenciaCentavos).toBe(-500);
    // Administración recibe el aviso del faltante, con la nota.
    const { avisos } = await avisosPendientes(db);
    const delCierre = avisos.find(
      (a) => a.enlace === `/panel/cierres/${turno.id}`,
    );
    expect(delCierre?.titulo).toBe("Caja 2 cerró con $5,00 de menos");
    expect(delCierre?.detalle).toMatch(/Se pagó al heladero/);
    expect(delCierre?.diferenciaCentavos).toBe(-500);
    await expect(vender(turno.id, "efectivo")).rejects.toThrow(/se cerró/);
    await expect(
      cerrarTurno(db, { turnoId: turno.id, conteo: {}, usuarioId: cajero }),
    ).rejects.toThrow(/se cerró/);
  });

  it("cuadra exacto sin nota", async () => {
    const turno = (await listarCajas(db)).find((c) => c.id === caja1)?.turno;
    if (!turno) throw new Error("sin turno");
    const esperado = (await resumenDeTurno(db, turno.id)).esperadoCentavos;
    const r = await cerrarTurno(db, {
      turnoId: turno.id,
      conteo: { m1: esperado },
      usuarioId: cajero,
    });
    expect(r.diferenciaCentavos).toBe(0);
    const { avisos } = await avisosPendientes(db);
    expect(avisos.some((a) => a.enlace === `/panel/cierres/${turno.id}`)).toBe(
      false,
    );
  });

  it("administración: no se pausa una caja abierta ni se borra una con cierres", async () => {
    const nueva = await crearCaja(db, "Caja 3");
    await expect(crearCaja(db, "Caja 3")).rejects.toThrow(/Ya hay/);
    await abrirTurno(db, {
      cajaId: nueva,
      fondoCentavos: 0,
      usuarioId: cajero,
    });
    await expect(cambiarActivaCaja(db, nueva, false)).rejects.toThrow(
      /está abierta/,
    );
    await expect(quitarCaja(db, caja1)).rejects.toThrow(/cierres guardados/);
    const vacia = await crearCaja(db, "Caja 4");
    await quitarCaja(db, vacia);
    await cambiarActivaCaja(db, caja2, false);
    await expect(
      abrirTurno(db, { cajaId: caja2, fondoCentavos: 0, usuarioId: cajero }),
    ).rejects.toThrow(/pausada/);
  });
});
