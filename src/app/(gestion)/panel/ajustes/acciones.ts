"use server";

import { revalidatePath } from "next/cache";
import { esquemaAjustes, guardarAjustes } from "@/datos/ajustes";
import { db } from "@/db";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { exigirPermiso } from "@/lib/sesion";

export async function guardarAjustesAccion(
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("ajustes:editar");
  const valores = textos(formData);
  const resultado = esquemaAjustes.safeParse(valores);
  if (!resultado.success) return falloDeValidacion(resultado.error, valores);
  try {
    await guardarAjustes(db, resultado.data);
  } catch (error) {
    return fallo(error, valores);
  }
  // El IVA y los datos del local se usan en todo el panel y en el sitio.
  revalidatePath("/", "layout");
  return exito(
    "Ajustes guardados. El IVA nuevo se aplica desde la próxima venta.",
  );
}
