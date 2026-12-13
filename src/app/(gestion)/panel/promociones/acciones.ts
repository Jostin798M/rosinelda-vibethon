"use server";

import { revalidatePath } from "next/cache";
import {
  actualizarPromocion,
  cambiarActivaPromocion,
  crearPromocion,
  esquemaPromocion,
  quitarPromocion,
} from "@/datos/promociones";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

/** Caja, mesas y el sitio público muestran las promociones. */
function refrescar() {
  revalidatePath("/", "layout");
}

/** Crea (id = null) o edita una promoción. */
export async function guardarPromocionAccion(
  id: number | null,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("promociones:gestionar");
  const valores = textos(formData);
  // Los días llegan como varias casillas con el mismo nombre.
  valores.dias = formData.getAll("dias").map(String).join(",");
  const r = esquemaPromocion.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    if (id === null) await crearPromocion(db, r.data);
    else await actualizarPromocion(db, id, r.data);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito(id === null ? "Promoción creada." : "Promoción guardada.");
}

export async function cambiarActivaAccion(id: number, activa: boolean) {
  idsValidos(id);
  await exigirPermiso("promociones:gestionar");
  await cambiarActivaPromocion(db, id, activa);
  refrescar();
}

export async function quitarPromocionAccion(id: number) {
  idsValidos(id);
  await exigirPermiso("promociones:gestionar");
  await quitarPromocion(db, id);
  refrescar();
}
