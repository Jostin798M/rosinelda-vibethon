"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import {
  deshacer,
  eliminarConDeshacer,
  rehacer,
  siguienteCambio,
  tiposDelCambio,
} from "@/datos/deshacer";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo } from "@/lib/acciones";
import { exigirPermiso, exigirSesion } from "@/lib/sesion";

const ids = z.array(z.number().int().positive()).max(500);
const seleccion = z.object({
  productos: ids,
  insumos: ids,
  usuarios: z.array(z.string().min(1).max(64)).max(200).optional(),
});
const area = z.enum(["bodega", "usuarios"]);

function refrescar() {
  revalidatePath("/panel", "layout");
  revalidatePath("/", "layout");
}

/**
 * Pide el permiso de lo que se toca: catálogo (productos), bodega
 * (insumos), usuarios.
 */
async function exigirPara(t: {
  productos: boolean;
  insumos: boolean;
  usuarios?: boolean;
}) {
  if (t.productos) await exigirPermiso("catalogo:editar");
  if (t.insumos) await exigirPermiso("inventario:editar");
  if (t.usuarios) await exigirPermiso("usuarios:gestionar");
  return exigirSesion();
}

/** Elimina varios productos o insumos a la vez, con opción de deshacer. */
export async function eliminarSeleccionAccion(
  entrada: unknown,
): Promise<EstadoAccion> {
  const sel = seleccion.safeParse(entrada);
  if (!sel.success) return { ok: false, mensaje: "Selección no válida." };
  const { user } = await exigirPara({
    productos: sel.data.productos.length > 0,
    insumos: sel.data.insumos.length > 0,
    usuarios: (sel.data.usuarios?.length ?? 0) > 0,
  });
  try {
    const { cuantos } = await eliminarConDeshacer(db, user.id, sel.data);
    refrescar();
    return exito(
      cuantos === 1
        ? "Se eliminó. Puedes deshacerlo."
        : `Se eliminaron ${cuantos}. Puedes deshacerlo.`,
    );
  } catch (error) {
    return fallo(error);
  }
}

/** Deshace o rehace el cambio que toca, con el permiso de lo que toca. */
export async function deshacerAccion(
  para: "deshacer" | "rehacer",
  enArea: "bodega" | "usuarios" = "bodega",
): Promise<EstadoAccion> {
  const { user } = await exigirSesion();
  const zona = area.parse(enArea);
  const c = await siguienteCambio(db, user.id, para, zona);
  if (!c)
    return {
      ok: false,
      mensaje:
        para === "deshacer"
          ? "No hay nada que deshacer."
          : "No hay nada que rehacer.",
    };
  await exigirPara(tiposDelCambio(c.copia));
  try {
    const resumen =
      para === "deshacer"
        ? await deshacer(db, user.id, zona)
        : await rehacer(db, user.id, zona);
    refrescar();
    return exito(
      para === "deshacer"
        ? `Deshecho: ${resumen.toLowerCase()}.`
        : `Rehecho: ${resumen.toLowerCase()}.`,
    );
  } catch (error) {
    return fallo(error);
  }
}
