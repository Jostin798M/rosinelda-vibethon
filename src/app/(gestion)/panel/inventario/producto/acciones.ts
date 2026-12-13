"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { guardarProducto } from "@/datos/catalogo";
import { eliminarConDeshacer } from "@/datos/deshacer";
import { detalleDeProducto } from "@/datos/disponibilidad";
import { ErrorDeNegocio } from "@/datos/errores";
import {
  borrarImagen,
  imagenDelFormulario,
  subirImagen,
  validarImagen,
} from "@/datos/medios";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { aCentavos } from "@/lib/dinero";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso, exigirSesion } from "@/lib/sesion";

/** Una fila del editor de receta, tal como llega del formulario. */
const filaReceta = z.object({
  insumoId: z.number().int().positive().nullable(),
  cantidad: z.string(),
  basico: z.boolean().optional(),
});

const receta = z.string().transform((texto, ctx) => {
  let filas: z.infer<typeof filaReceta>[];
  try {
    filas = z.array(filaReceta).parse(JSON.parse(texto));
  } catch {
    ctx.addIssue({ code: "custom", message: "No se pudo leer la receta." });
    return z.NEVER;
  }
  if (filas.length === 0) {
    ctx.addIssue({
      code: "custom",
      message: "Agrega al menos un insumo, para descontarlo al vender.",
    });
    return z.NEVER;
  }
  const lineas = [];
  for (const f of filas) {
    if (f.insumoId === null) {
      ctx.addIssue({
        code: "custom",
        message: "Elige el insumo en cada fila de la receta.",
      });
      return z.NEVER;
    }
    if (!/^\d+$/.test(f.cantidad.trim()) || Number(f.cantidad) <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Cada insumo necesita una cantidad entera mayor que cero.",
      });
      return z.NEVER;
    }
    lineas.push({
      insumoId: f.insumoId,
      cantidad: Number(f.cantidad),
      basico: f.basico ?? false,
    });
  }
  return lineas;
});

const esquema = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del producto.").max(80),
  precio: z
    .string()
    .trim()
    .transform((v, ctx) => {
      try {
        return aCentavos(v);
      } catch {
        ctx.addIssue({
          code: "custom",
          message: "Escribe el precio en dólares, por ejemplo 3,50.",
        });
        return z.NEVER;
      }
    }),
  categoriaId: z
    .string()
    .regex(/^\d+$/, "Elige la categoría.")
    .transform(Number),
  descripcion: z
    .string()
    .trim()
    .max(300, "Máximo 300 caracteres.")
    .transform((v) => v || null),
  receta,
});

export async function guardarProductoAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("catalogo:editar");
  const valores = textos(formData);
  const r = esquema.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);

  const nueva = imagenDelFormulario(formData);
  let subida: string | null = null;
  let anterior: string | null = null;
  try {
    const actual = await detalleDeProducto(db, id);
    if (!actual) throw new ErrorDeNegocio("El producto no existe.");
    anterior = actual.imagenUrl;
    let imagenUrl = actual.imagenUrl;
    if (nueva) {
      validarImagen(nueva);
      subida = await subirImagen(nueva, "productos", r.data.nombre);
      imagenUrl = subida;
    } else if (formData.get("quitarImagen") === "1") {
      imagenUrl = null;
    }
    await guardarProducto(
      db,
      id,
      {
        categoriaId: r.data.categoriaId,
        nombre: r.data.nombre,
        descripcion: r.data.descripcion,
        precioCentavos: r.data.precio,
        imagenUrl,
        activo: formData.get("activo") === "on",
        destacado: formData.get("destacado") === "on",
      },
      r.data.receta,
    );
    if (imagenUrl !== anterior) await borrarImagen(anterior);
  } catch (error) {
    // Si no se guardó, la foto recién subida sobra.
    await borrarImagen(subida);
    return fallo(error, valores);
  }
  revalidatePath("/", "layout");
  return exito("Producto guardado.");
}

/**
 * Producto nuevo desde la ventana «Nuevo producto» del inventario. Queda a
 * la venta y sin destacar; al crearlo se abre su ficha.
 */
export async function crearProductoAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("catalogo:editar");
  const valores = textos(formData);
  const r = esquema.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);

  const foto = imagenDelFormulario(formData);
  let subida: string | null = null;
  let id: number;
  try {
    if (foto) {
      validarImagen(foto);
      subida = await subirImagen(foto, "productos", r.data.nombre);
    }
    id = await guardarProducto(
      db,
      null,
      {
        categoriaId: r.data.categoriaId,
        nombre: r.data.nombre,
        descripcion: r.data.descripcion,
        precioCentavos: r.data.precio,
        imagenUrl: subida,
        activo: true,
        destacado: false,
      },
      r.data.receta,
    );
  } catch (error) {
    // Si no se creó, la foto recién subida sobra.
    await borrarImagen(subida);
    return fallo(error, valores);
  }
  revalidatePath("/", "layout");
  redirect(`/panel/inventario/producto/${id}`);
}

/** Elimina un producto (ver eliminarProducto) y vuelve a Productos. */
export async function eliminarProductoAccion(
  id: number,
  _p: EstadoAccion,
  _f: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("catalogo:editar");
  const { user } = await exigirSesion();
  try {
    await eliminarConDeshacer(db, user.id, { productos: [id], insumos: [] });
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel", "layout");
  revalidatePath("/", "layout");
  redirect("/panel/inventario");
}
