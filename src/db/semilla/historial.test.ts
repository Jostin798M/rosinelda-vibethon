import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { listarCajas } from "@/datos/cajas";
import { rangoDePeriodo, totalesDeVentas } from "@/datos/resumen";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "./cargar";
import { cargarHistorial, type ResumenHistorial } from "./historial";

let db: Db;
let cerrar: () => void;
let resumen: ResumenHistorial;
// Sábado 12 de diciembre de 2026, 17:00 en Ecuador.
const ahora = Date.UTC(2026, 11, 12, 22, 0);

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  resumen = await cargarHistorial(db, {
    dias: 7,
    ahora,
    comprobanteUrl: "https://ejemplo.test/comprobante.webp",
  });
}, 120_000);
afterAll(() => cerrar());

describe("historial de demostración", () => {
  it("crea ventas reales con factura y pago, en las horas del local", async () => {
    expect(resumen.dias).toBe(7);
    expect(resumen.ventas).toBeGreaterThan(150);
    const ventas = await db.select().from(t.venta);
    expect(ventas.length).toBe(resumen.ventas);
    expect(await db.$count(t.factura)).toBe(resumen.ventas);
    for (const v of ventas) {
      const hora = new Date(v.creadoEn.getTime() - 5 * 3_600_000).getUTCHours();
      expect(hora).toBeGreaterThanOrEqual(9);
      expect(hora).toBeLessThan(20);
      expect(v.creadoEn.getTime()).toBeLessThan(ahora);
    }
    const metodos = new Set(
      (await db.select().from(t.pago)).map((p) => p.metodo),
    );
    expect(metodos).toEqual(new Set(["efectivo", "tarjeta", "transferencia"]));
  });

  it("el stock nunca queda negativo y los días pasados cierran cuadrando (salvo los descuadres)", async () => {
    for (const i of await db.select().from(t.insumo))
      expect(i.stockActual).toBeGreaterThanOrEqual(0);
    const turnos = await db.select().from(t.turnoCaja);
    const cerrados = turnos.filter((x) => x.estado === "cerrado");
    expect(cerrados.length).toBe(resumen.cierres);
    const descuadrados = cerrados.filter(
      (x) => x.contadoCentavos !== x.esperadoCentavos,
    );
    expect(descuadrados.length).toBe(resumen.descuadres);
    // Un aviso por descuadre; solo el más reciente queda sin ver (los
    // demás ya se revisaron con visto bueno).
    const avisos = await db.select().from(t.aviso);
    expect(avisos.length).toBe(resumen.descuadres);
    expect(avisos.filter((a) => a.vistoEn === null).length).toBe(1);
    // Hoy la Caja 1 sigue abierta, con las ventas de hoy.
    const caja1 = (await listarCajas(db))[0];
    expect(caja1.turno).not.toBeNull();
  });

  it("el panel suma lo mismo que las ventas de hoy", async () => {
    const { actual } = rangoDePeriodo("hoy", ahora);
    const tot = await totalesDeVentas(db, actual);
    const hoy = (await db.select().from(t.venta)).filter(
      (v) => v.estado === "completada" && v.creadoEn >= actual.desde,
    );
    expect(tot.totalCentavos).toBe(
      hoy.reduce((s, v) => s + v.totalCentavos, 0),
    );
    expect(tot.ventas).toBeGreaterThan(20);
  });
});
