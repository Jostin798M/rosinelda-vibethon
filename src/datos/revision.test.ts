import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { cargarHistorial } from "@/db/semilla/historial";
import { resumenDeTurno } from "./cajas";
import { rangoDePeriodo } from "./resumen";
import {
  descuentosDe,
  diferenciasDeCaja,
  repartir,
  revisarDescuadre,
  revisionDeCierre,
} from "./revision";

describe("repartir un faltante", () => {
  it("según lo que cobró cada uno, y la suma da exacto", () => {
    const r = repartir(500, [
      { usuarioId: "a", totalCentavos: 7000 },
      { usuarioId: "b", totalCentavos: 3000 },
    ]);
    expect(r).toEqual([
      { usuarioId: "a", montoCentavos: 350 },
      { usuarioId: "b", montoCentavos: 150 },
    ]);
    const tres = repartir(100, [
      { usuarioId: "a", totalCentavos: 1 },
      { usuarioId: "b", totalCentavos: 1 },
      { usuarioId: "c", totalCentavos: 1 },
    ]);
    expect(tres.reduce((s, x) => s + x.montoCentavos, 0)).toBe(100);
    expect(tres.map((x) => x.montoCentavos).sort()).toEqual([33, 33, 34]);
  });

  it("si nadie cobró, en partes iguales", () => {
    expect(
      repartir(250, [
        { usuarioId: "a", totalCentavos: 0 },
        { usuarioId: "b", totalCentavos: 0 },
      ]).map((x) => x.montoCentavos),
    ).toEqual([125, 125]);
  });
});

let db: Db;
let cerrar: () => void;
let admin: string;
const ahora = Date.UTC(2026, 11, 12, 22, 0);

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db);
  await cargarHistorial(db, { dias: 8, ahora, revisar: false });
  admin =
    (await db.query.usuario.findFirst({ where: eq(t.usuario.role, "admin") }))
      ?.id ?? "";
}, 120_000);
afterAll(() => cerrar());

async function descuadres() {
  const turnos = await db.select().from(t.turnoCaja);
  const con = turnos.filter(
    (x) => x.estado === "cerrado" && x.contadoCentavos !== x.esperadoCentavos,
  );
  const falta = con.find(
    (x) => (x.contadoCentavos ?? 0) < (x.esperadoCentavos ?? 0),
  );
  const sobra = con.find(
    (x) => (x.contadoCentavos ?? 0) > (x.esperadoCentavos ?? 0),
  );
  if (!falta || !sobra) throw new Error("El historial debía traer descuadres.");
  return { falta, sobra };
}

describe("revisar un cierre que no cuadró", () => {
  it("no se descuenta más de lo que faltó", async () => {
    const { falta } = await descuadres();
    const r = await resumenDeTurno(db, falta.id);
    await expect(
      revisarDescuadre(db, {
        turnoId: falta.id,
        decision: "descontar",
        descuentos: [
          { usuarioId: r.cajeros[0].usuarioId, montoCentavos: 99_999 },
        ],
        adminId: admin,
      }),
    ).rejects.toThrow(/más de lo que faltó/);
  });

  it("sin visto bueno: se descuenta, marca el aviso visto y sale en el panel", async () => {
    const { falta } = await descuadres();
    const faltante =
      (falta.esperadoCentavos ?? 0) - (falta.contadoCentavos ?? 0);
    const r = await resumenDeTurno(db, falta.id);
    const reparto = repartir(faltante, r.cajeros);
    await revisarDescuadre(db, {
      turnoId: falta.id,
      decision: "descontar",
      descuentos: reparto,
      adminId: admin,
    });
    const rev = await revisionDeCierre(db, falta.id);
    expect(rev.revision).toBe("no_aprobado");
    expect(rev.descuentos.reduce((s, d) => s + d.montoCentavos, 0)).toBe(
      faltante,
    );
    const [av] = await db
      .select()
      .from(t.aviso)
      .where(eq(t.aviso.turnoId, falta.id));
    expect(av.vistoEn).not.toBeNull();
    await expect(
      revisarDescuadre(db, {
        turnoId: falta.id,
        decision: "visto_bueno",
        descuentos: [],
        adminId: admin,
      }),
    ).rejects.toThrow(/ya se revisó/);

    const { actual } = rangoDePeriodo("mes", ahora);
    const dif = await diferenciasDeCaja(db, actual);
    expect(dif.faltanteCentavos).toBe(faltante);
    expect(dif.localCentavos).toBe(0);
    // El desglose siempre suma lo que faltó en total.
    expect(
      dif.localCentavos +
        dif.descontadoCentavos +
        dif.aceptadoCentavos +
        dif.porRevisarCentavos,
    ).toBe(dif.faltanteCentavos);
    expect(
      dif.historial.find((h) => h.turnoId === falta.id)?.cerradoPor,
    ).toBeTruthy();
    expect(dif.descuentos.reduce((s, d) => s + d.totalCentavos, 0)).toBe(
      faltante,
    );
    const suyo = await descuentosDe(db, reparto[0].usuarioId, actual);
    expect(suyo.totalCentavos).toBe(reparto[0].montoCentavos);
  });

  it("lo que sobró no se descuenta: solo visto bueno, y suma en sobrantes", async () => {
    const { sobra } = await descuadres();
    await expect(
      revisarDescuadre(db, {
        turnoId: sobra.id,
        decision: "local",
        descuentos: [],
        adminId: admin,
      }),
    ).rejects.toThrow(/solo se le da el visto bueno/);
    await revisarDescuadre(db, {
      turnoId: sobra.id,
      decision: "visto_bueno",
      descuentos: [],
      adminId: admin,
    });
    const { actual } = rangoDePeriodo("mes", ahora);
    const dif = await diferenciasDeCaja(db, actual);
    expect(dif.sobranteCentavos).toBe(
      (sobra.contadoCentavos ?? 0) - (sobra.esperadoCentavos ?? 0),
    );
    expect(dif.pendientes).toBe(0);
  });
});
