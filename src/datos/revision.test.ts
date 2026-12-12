import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import * as t from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { cargarSemilla } from "@/db/semilla/cargar";
import { cargarHistorial } from "@/db/semilla/historial";
import { rangoDePeriodo } from "./resumen";
import {
  descuentosDe,
  diferenciasDeCaja,
  revisarDescuadre,
  revisionDeCierre,
} from "./revision";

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
  it("sin visto bueno: se descuenta entero a quien cerró y sale en el panel", async () => {
    const { falta } = await descuadres();
    const faltante =
      (falta.esperadoCentavos ?? 0) - (falta.contadoCentavos ?? 0);
    await revisarDescuadre(db, {
      turnoId: falta.id,
      decision: "descontar",
      adminId: admin,
    });
    const rev = await revisionDeCierre(db, falta.id);
    expect(rev.revision).toBe("no_aprobado");
    expect(rev.descuentos).toEqual([
      expect.objectContaining({
        usuarioId: falta.cerradoPor,
        montoCentavos: faltante,
      }),
    ]);
    const [av] = await db
      .select()
      .from(t.aviso)
      .where(eq(t.aviso.turnoId, falta.id));
    expect(av.vistoEn).not.toBeNull();
    await expect(
      revisarDescuadre(db, {
        turnoId: falta.id,
        decision: "visto_bueno",
        adminId: admin,
      }),
    ).rejects.toThrow(/ya se revisó/);

    const { actual } = rangoDePeriodo("mes", ahora);
    const dif = await diferenciasDeCaja(db, actual);
    expect(dif.faltanteCentavos).toBe(faltante);
    expect(dif.descontadoCentavos).toBe(faltante);
    expect(dif.localCentavos).toBe(0);
    // El desglose siempre suma lo que faltó en total.
    expect(
      dif.localCentavos + dif.descontadoCentavos + dif.porRevisarCentavos,
    ).toBe(dif.faltanteCentavos);
    const suyo = await descuentosDe(db, falta.cerradoPor ?? "", actual);
    expect(suyo.totalCentavos).toBe(faltante);
  });

  it("lo que sobró no se descuenta: solo visto bueno, y suma en sobrantes", async () => {
    const { sobra } = await descuadres();
    await expect(
      revisarDescuadre(db, {
        turnoId: sobra.id,
        decision: "descontar",
        adminId: admin,
      }),
    ).rejects.toThrow(/solo se le da el visto bueno/);
    await revisarDescuadre(db, {
      turnoId: sobra.id,
      decision: "visto_bueno",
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
