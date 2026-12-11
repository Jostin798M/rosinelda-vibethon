/**
 * Promociones: administración las crea a partir de lo que hay (productos
 * y su stock) y caja las aplica sola. El sitio público muestra las
 * vigentes.
 */
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import type { DbOTx } from "@/db/conexion";
import { categoria, producto, promocion } from "@/db/esquema";
import { aCentavos, ErrorDinero, porcentajeABp } from "@/lib/dinero";
import {
  aplicarPromociones,
  diasDe,
  type ReglaPromocion,
} from "@/lib/promociones";
import { ErrorDeNegocio } from "./errores";

/** «2026-12-15» → medianoche de ese día en Ecuador (UTC−5). */
export function inicioDeDia(texto: string) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 5));
}

/** Fecha de Ecuador como «2026-12-15», para los campos de fecha. */
export function aTextoDeFecha(fecha: Date) {
  return new Date(fecha.getTime() - 5 * 3_600_000).toISOString().slice(0, 10);
}

const DIA = 86_400_000;

/**
 * Valida el formulario. Todo llega como texto; «dias» ya viene unido con
 * comas («2,4»).
 */
export const esquemaPromocion = z
  .object({
    titulo: z.string().trim().min(3, "Ponle un nombre a la promoción.").max(80),
    etiqueta: z
      .string()
      .trim()
      .max(16, "La etiqueta es corta: «Martes», «2x1», «−20 %».")
      .transform((v) => v || null),
    descripcion: z
      .string()
      .trim()
      .max(240)
      .transform((v) => v || null),
    aplicaA: z.enum(["producto", "categoria"], "Elige a qué se aplica."),
    productoId: z.string().optional(),
    categoriaId: z.string().optional(),
    tipo: z.enum(["precio", "porcentaje"], "Elige el tipo de promoción."),
    precio: z.string().optional(),
    porcentaje: z.string().optional(),
    dias: z.string().optional(),
    inicia: z.string(),
    termina: z.string().optional(),
    activa: z
      .string()
      .optional()
      .transform((v) => v === "on"),
  })
  .transform((v, ctx) => {
    const error = (path: string, message: string) => {
      ctx.addIssue({ code: "custom", path: [path], message });
      return z.NEVER;
    };
    const productoId =
      v.aplicaA === "producto" ? Number(v.productoId) || null : null;
    const categoriaId =
      v.aplicaA === "categoria" ? Number(v.categoriaId) || null : null;
    if (v.aplicaA === "producto" && !productoId)
      return error("productoId", "Elige el producto.");
    if (v.aplicaA === "categoria" && !categoriaId)
      return error("categoriaId", "Elige la categoría.");
    if (v.aplicaA === "categoria" && v.tipo === "precio")
      return error(
        "tipo",
        "A una categoría entera solo se le puede poner un porcentaje.",
      );

    let precioPromoCentavos: number | null = null;
    let descuentoBp: number | null = null;
    try {
      if (v.tipo === "precio") precioPromoCentavos = aCentavos(v.precio ?? "");
      else descuentoBp = porcentajeABp(v.porcentaje ?? "");
    } catch (e) {
      if (!(e instanceof ErrorDinero)) throw e;
      return v.tipo === "precio"
        ? error("precio", "Escribe el precio de promoción, por ejemplo 3,75.")
        : error("porcentaje", "Escribe el porcentaje, por ejemplo 15.");
    }
    if (precioPromoCentavos !== null && precioPromoCentavos <= 0)
      return error("precio", "El precio debe ser mayor que cero.");
    if (descuentoBp !== null && (descuentoBp <= 0 || descuentoBp >= 10_000))
      return error("porcentaje", "El descuento va de 1 a 99 %.");

    const iniciaEn = inicioDeDia(v.inicia);
    if (!iniciaEn) return error("inicia", "Elige desde qué día vale.");
    const finDia = v.termina ? inicioDeDia(v.termina) : null;
    if (v.termina && !finDia) return error("termina", "Revisa la fecha.");
    // Vale hasta el final del día elegido.
    const terminaEn = finDia ? new Date(finDia.getTime() + DIA) : null;
    if (terminaEn && terminaEn <= iniciaEn)
      return error("termina", "Debe terminar después de empezar.");

    const dias = diasDe(v.dias ?? "");
    return {
      titulo: v.titulo,
      etiqueta: v.etiqueta,
      descripcion: v.descripcion,
      tipo: v.tipo,
      productoId,
      categoriaId,
      precioPromoCentavos,
      descuentoBp,
      dias: dias && dias.length < 7 ? dias.join(",") : null,
      iniciaEn,
      terminaEn,
      activa: v.activa,
    };
  });

export type DatosPromocion = z.infer<typeof esquemaPromocion>;

/** Todas, con el producto o la categoría a la que se aplican. */
export async function listarPromociones(db: DbOTx) {
  return db
    .select({
      id: promocion.id,
      titulo: promocion.titulo,
      etiqueta: promocion.etiqueta,
      descripcion: promocion.descripcion,
      tipo: promocion.tipo,
      productoId: promocion.productoId,
      categoriaId: promocion.categoriaId,
      precioPromoCentavos: promocion.precioPromoCentavos,
      descuentoBp: promocion.descuentoBp,
      dias: promocion.dias,
      iniciaEn: promocion.iniciaEn,
      terminaEn: promocion.terminaEn,
      activa: promocion.activa,
      producto: producto.nombre,
      productoImagen: producto.imagenUrl,
      productoPrecio: producto.precioCentavos,
      categoria: categoria.nombre,
    })
    .from(promocion)
    .leftJoin(producto, eq(producto.id, promocion.productoId))
    .leftJoin(categoria, eq(categoria.id, promocion.categoriaId))
    .orderBy(asc(promocion.orden), asc(promocion.id));
}

export type Promocion = Awaited<ReturnType<typeof listarPromociones>>[number];

/** Las reglas activas (las fechas y los días se revisan al aplicarlas). */
export async function reglasActivas(db: DbOTx): Promise<ReglaPromocion[]> {
  return db
    .select({
      id: promocion.id,
      titulo: promocion.titulo,
      etiqueta: promocion.etiqueta,
      tipo: promocion.tipo,
      productoId: promocion.productoId,
      categoriaId: promocion.categoriaId,
      precioPromoCentavos: promocion.precioPromoCentavos,
      descuentoBp: promocion.descuentoBp,
      dias: promocion.dias,
      iniciaEn: promocion.iniciaEn,
      terminaEn: promocion.terminaEn,
      activa: promocion.activa,
    })
    .from(promocion)
    .where(eq(promocion.activa, true));
}

/** Los productos con el precio que tienen ahora, con promoción si toca. */
export async function conPromociones<
  P extends { id: number; categoriaId: number; precioCentavos: number },
>(db: DbOTx, productos: P[], ahora = new Date()) {
  const reglas = await reglasActivas(db);
  return productos.map((p) => {
    const r = aplicarPromociones(p, reglas, ahora);
    return {
      ...p,
      precioCentavos: r.precioCentavos,
      precioNormalCentavos: r.precioNormalCentavos,
      promocion: r.promocion,
    };
  });
}

/** Un precio especial tiene que ser menor que el precio normal. */
async function revisarContraCatalogo(db: DbOTx, d: DatosPromocion) {
  if (d.tipo !== "precio" || d.productoId === null) return;
  const [p] = await db
    .select({ precio: producto.precioCentavos, nombre: producto.nombre })
    .from(producto)
    .where(eq(producto.id, d.productoId));
  if (!p) throw new ErrorDeNegocio("Ese producto ya no existe.");
  if ((d.precioPromoCentavos ?? 0) >= p.precio) {
    throw new ErrorDeNegocio(
      `El precio de promoción debe ser menor que el normal de ${p.nombre} ($${(p.precio / 100).toFixed(2).replace(".", ",")}).`,
    );
  }
}

export async function crearPromocion(db: DbOTx, d: DatosPromocion) {
  await revisarContraCatalogo(db, d);
  const [ultima] = await db
    .select({ orden: sql<number>`coalesce(max(${promocion.orden}), 0)` })
    .from(promocion);
  const [p] = await db
    .insert(promocion)
    .values({ ...d, orden: Number(ultima?.orden ?? 0) + 1 })
    .returning({ id: promocion.id });
  return p.id;
}

export async function actualizarPromocion(
  db: DbOTx,
  id: number,
  d: DatosPromocion,
) {
  await revisarContraCatalogo(db, d);
  const r = await db
    .update(promocion)
    .set(d)
    .where(eq(promocion.id, id))
    .returning({ id: promocion.id });
  if (!r.length) throw new ErrorDeNegocio("Esa promoción ya no existe.");
}

export async function cambiarActivaPromocion(
  db: DbOTx,
  id: number,
  activa: boolean,
) {
  await db.update(promocion).set({ activa }).where(eq(promocion.id, id));
}

export async function quitarPromocion(db: DbOTx, id: number) {
  await db.delete(promocion).where(eq(promocion.id, id));
}

/**
 * «En base a lo que se tiene»: los productos para los que hay más
 * porciones en bodega y que hoy no tienen promoción. Buenos candidatos
 * para mover stock antes de que se dañe (sobre todo fruta y helado).
 */
export function sugerencias<
  P extends {
    id: number;
    porciones: number;
    promocion: unknown;
  },
>(productos: P[], cuantas = 4) {
  return productos
    .filter((p) => p.porciones > 0 && !p.promocion)
    .sort((a, b) => b.porciones - a.porciones)
    .slice(0, cuantas);
}

/** Categorías activas, para promociones de categoría entera. */
export async function categoriasParaPromocion(db: DbOTx) {
  return db
    .select({ id: categoria.id, nombre: categoria.nombre })
    .from(categoria)
    .where(eq(categoria.activa, true))
    .orderBy(asc(categoria.orden));
}
