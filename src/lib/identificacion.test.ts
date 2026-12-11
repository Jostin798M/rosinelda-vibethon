import { describe, expect, it } from "vitest";
import {
  esCedulaValida,
  esPasaporteValido,
  esRucValido,
} from "./identificacion";

describe("cédula", () => {
  it("acepta cédulas con verificador correcto", () => {
    expect(esCedulaValida("1710034065")).toBe(true);
    expect(esCedulaValida("0102030407")).toBe(false);
  });
  it("rechaza forma, provincia o verificador incorrectos", () => {
    expect(esCedulaValida("1710034066")).toBe(false); // verificador
    expect(esCedulaValida("9910034065")).toBe(false); // provincia
    expect(esCedulaValida("171003406")).toBe(false); // 9 dígitos
    expect(esCedulaValida("17100340a5")).toBe(false);
  });
});

describe("RUC", () => {
  it("persona natural: cédula válida + establecimiento", () => {
    expect(esRucValido("1710034065001")).toBe(true);
    expect(esRucValido("1710034065000")).toBe(false);
    expect(esRucValido("1710034066001")).toBe(false);
  });
  it("sociedades y públicas: solo la forma", () => {
    expect(esRucValido("1790012345001")).toBe(true);
    expect(esRucValido("1760001234001")).toBe(true);
    expect(esRucValido("1770001234001")).toBe(false);
  });
});

describe("pasaporte", () => {
  it("letras y números", () => {
    expect(esPasaporteValido("AB123456")).toBe(true);
    expect(esPasaporteValido("AB 12")).toBe(false);
  });
});
