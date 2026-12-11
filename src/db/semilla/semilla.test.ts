import { verifyPassword } from "better-auth/crypto";
import { and, eq, isNull, lt, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Db } from "../conexion";
import * as t from "../esquema";
import { crearDbDePrueba } from "../prueba";
import { cargarSemilla, type Medios } from "./cargar";
import { CATEGORIAS, INSUMOS, USUARIOS } from "./datos";

const mediosFalsos: Medios = {
  imagen: (s) => `https://blob.test/productos/${s}.webp`,
  video: (s) => `https://blob.test/videos/${s}.mp4`,
  arteRedes: (s) => `https://blob.test/redes/${s}.webp`,
  elemento: (s) => `https://blob.test/sitio/${s}.webp`,
  libre: (s) => `https://blob.test/libres/${s}.webp`,
};

let db: Db;
let cerrar: () => void;

beforeAll(async () => {
  ({ db, cerrar } = await crearDbDePrueba());
  await cargarSemilla(db, mediosFalsos);
});
afterAll(() => cerrar());

describe("semilla de demostración", () => {
  it("carga todo el catálogo", async () => {
    const total = CATEGORIAS.reduce((s, c) => s + c.productos.length, 0);
    expect(await db.$count(t.producto)).toBe(total);
    expect(await db.$count(t.categoria)).toBe(CATEGORIAS.length);
    expect(await db.$count(t.insumo)).toBe(INSUMOS.length);
  });

  it("todo producto tiene receta, para poder descontar stock al venderlo", async () => {
    const sinReceta = await db
      .select({ nombre: t.producto.nombre })
      .from(t.producto)
      .leftJoin(t.receta, eq(t.receta.productoId, t.producto.id))
      .where(isNull(t.receta.productoId));
    expect(sinReceta).toEqual([]);
  });

  it("cubre los tipos que piden las bases: sabores, conos, copas, toppings y bebidas", async () => {
    const slugs = (
      await db.select({ slug: t.categoria.slug }).from(t.categoria)
    ).map((c) => c.slug);
    expect(slugs).toEqual(
      expect.arrayContaining([
        "sabores",
        "conos",
        "copas",
        "toppings",
        "bebidas",
      ]),
    );
  });

  it("el stock inicial coincide con su movimiento de ingreso", async () => {
    const descuadres = await db
      .select({ nombre: t.insumo.nombre })
      .from(t.insumo)
      .innerJoin(
        t.movimientoInventario,
        eq(t.movimientoInventario.insumoId, t.insumo.id),
      )
      .where(
        sql`${t.movimientoInventario.stockResultante} <> ${t.insumo.stockActual}`,
      );
    expect(descuadres).toEqual([]);
  });

  it("deja algunos insumos bajo el mínimo para mostrar la alerta", async () => {
    const bajos = await db.$count(
      t.insumo,
      lt(t.insumo.stockActual, t.insumo.stockMinimo),
    );
    expect(bajos).toBeGreaterThan(0);
  });

  it("crea los usuarios con contraseña cifrada y su rol", async () => {
    for (const u of USUARIOS) {
      const [fila] = await db
        .select({ rol: t.usuario.role, hash: t.cuenta.password })
        .from(t.usuario)
        .innerJoin(t.cuenta, eq(t.cuenta.userId, t.usuario.id))
        .where(
          and(
            eq(t.usuario.email, u.correo),
            eq(t.cuenta.providerId, "credential"),
          ),
        );
      expect(fila.rol).toBe(u.rol);
      expect(fila.hash).not.toContain(u.contrasena);
      expect(
        await verifyPassword({ hash: fila.hash ?? "", password: u.contrasena }),
      ).toBe(true);
      expect(
        await verifyPassword({ hash: fila.hash ?? "", password: "otra" }),
      ).toBe(false);
    }
  });

  it("enlaza fotos y videos solo a los productos que los tienen", async () => {
    const [copa] = await db
      .select()
      .from(t.producto)
      .where(eq(t.producto.slug, "copa-rosinelda"));
    expect(copa.imagenUrl).toBe(
      "https://blob.test/productos/copa-rosinelda.webp",
    );
    expect(copa.videoUrl).toBe("https://blob.test/videos/copa-rosinelda.mp4");
    const [cono] = await db
      .select()
      .from(t.producto)
      .where(eq(t.producto.slug, "cono"));
    // Sin foto propia, usa la libre que le corresponde.
    expect(cono.imagenUrl).toBe("https://blob.test/libres/cono.webp");
  });

  it("configura el IVA en 15 % y deja el contador de facturas en cero", async () => {
    const [ajuste] = await db.select().from(t.ajusteLocal);
    expect(ajuste.ivaBp).toBe(1500);
    const [sec] = await db
      .select()
      .from(t.secuencia)
      .where(eq(t.secuencia.nombre, "factura"));
    expect(sec.valor).toBe(0);
  });

  it("se puede repetir sin duplicar nada", async () => {
    const antes = await db.$count(t.producto);
    await cargarSemilla(db, mediosFalsos);
    expect(await db.$count(t.producto)).toBe(antes);
    expect(await db.$count(t.usuario)).toBe(USUARIOS.length);
  });

  it("cada insumo tiene tipo y una capacidad que cubre su mínimo", async () => {
    const insumos = await db.select().from(t.insumo);
    for (const i of insumos) {
      if (i.nombre !== "Hielo") expect(i.tipo, i.nombre).not.toBe("otro");
      expect(i.capacidad, i.nombre).toBeGreaterThanOrEqual(i.stockMinimo);
    }
    const tipos = new Set(insumos.map((i) => i.tipo));
    for (const tipo of ["helado", "fruta", "lacteo", "empaque", "preparado"])
      expect(tipos).toContain(tipo);
  });

  it("la fresa usa la foto de la marca; el resto, fotos libres reales", async () => {
    const fotos = await db
      .select({ nombre: t.insumo.nombre, url: t.insumo.imagenUrl })
      .from(t.insumo);
    const fresa = fotos.find((f) => f.nombre === "Fresa");
    expect(fresa?.url).toBe("https://blob.test/sitio/fresa.webp");
    expect(fotos.find((f) => f.nombre === "Helado de mora")?.url).toBe(
      "https://blob.test/libres/mora.webp",
    );
    for (const f of fotos) expect(f.url, f.nombre).not.toBeNull();
  });
});
