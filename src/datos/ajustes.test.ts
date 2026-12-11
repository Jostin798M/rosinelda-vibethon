import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "@/db/conexion";
import { ajusteLocal } from "@/db/esquema";
import { crearDbDePrueba } from "@/db/prueba";
import { esquemaAjustes, guardarAjustes, obtenerAjustes } from "./ajustes";

/** Formulario válido, como llega del navegador: todo texto. */
const formulario = (cambios: Record<string, string> = {}) => ({
  nombre: "Rosinelda",
  eslogan: "El placer de saborear",
  direccion: "Bartolomé García 6-26 y Teodoro Gómez",
  referencia: "",
  ciudad: "Ibarra",
  telefono: "06 264 0108",
  whatsapp: "+593 99 257 9079",
  correo: "",
  horario: "Lunes a domingo, 09:00 a 19:45",
  mapaConsulta: "Rosinelda Ibarra",
  latitud: "0,34246",
  longitud: "-78.12092",
  facebookUrl: "https://www.facebook.com/rosinelda",
  instagramUrl: "",
  tiktokUrl: "",
  iva: "15",
  razonSocial: "Rosinelda (demostración)",
  ruc: "1099999999001",
  establecimiento: "001",
  puntoEmision: "002",
  ...cambios,
});

const errorDe = (cambios: Record<string, string>) => {
  const r = esquemaAjustes.safeParse(formulario(cambios));
  return r.success ? null : r.error.issues.map((i) => i.message).join(" | ");
};

describe("validación de ajustes", () => {
  it("acepta un formulario correcto y normaliza los valores", () => {
    const datos = esquemaAjustes.parse(formulario());
    expect(datos).toMatchObject({
      whatsapp: "593992579079",
      latitud: 0.34246,
      longitud: -78.12092,
      iva: 1500,
      referencia: null,
      correo: null,
      instagramUrl: null,
    });
  });

  it.each([
    ["15", 1500],
    ["12", 1200],
    ["0", 0],
    ["15,5", 1550],
    ["100", 10000],
  ])("IVA «%s» → %i puntos básicos", (iva, bp) => {
    expect(esquemaAjustes.parse(formulario({ iva })).iva).toBe(bp);
  });

  it.each([
    [{ iva: "101" }, /IVA/],
    [{ iva: "-1" }, /IVA/],
    [{ iva: "quince" }, /IVA/],
    [{ ruc: "123" }, /RUC/],
    [{ ruc: "1099999999002" }, /RUC/],
    [{ establecimiento: "1" }, /establecimiento/],
    [{ whatsapp: "099-abc" }, /WhatsApp/],
    [{ correo: "no-es-correo" }, /correo/],
    [{ facebookUrl: "facebook.com/rosinelda" }, /https/],
    [{ facebookUrl: "javascript:alert(1)" }, /https/],
    [{ latitud: "95" }, /latitud/],
    [{ longitud: "abc" }, /longitud/],
    [{ nombre: "   " }, /nombre/],
  ])("rechaza %o con un mensaje claro", (cambios, mensaje) => {
    expect(errorDe(cambios)).toMatch(mensaje);
  });
});

describe("guardar ajustes", () => {
  let db: Db;
  let cerrar: () => void;
  beforeAll(async () => {
    ({ db, cerrar } = await crearDbDePrueba());
    await db.insert(ajusteLocal).values({
      nombre: "X",
      direccion: "X",
      ciudad: "X",
      razonSocial: "X",
      ruc: "1099999999001",
    });
  });
  afterAll(() => cerrar());

  it("guarda y lee la misma fila, con el IVA en puntos básicos", async () => {
    await guardarAjustes(db, esquemaAjustes.parse(formulario({ iva: "12" })));
    const a = await obtenerAjustes(db);
    expect(a).toMatchObject({
      id: 1,
      nombre: "Rosinelda",
      ivaBp: 1200,
      puntoEmision: "002",
      latitud: 0.34246,
    });
    expect(await db.$count(ajusteLocal)).toBe(1);
  });
});
