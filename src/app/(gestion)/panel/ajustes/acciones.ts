"use server";

import { revalidatePath } from "next/cache";
import { esquemaAjustes, guardarAjustes } from "@/datos/ajustes";
import {
  actualizarCuenta,
  crearCuenta,
  esquemaCuenta,
  quitarCuenta,
} from "@/datos/cuentas-bancarias";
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

/** Crea (id = null) o edita una cuenta bancaria. */
export async function guardarCuentaAccion(
  id: number | null,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("ajustes:editar");
  const valores = textos(formData);
  const r = esquemaCuenta.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    if (id === null) await crearCuenta(db, r.data);
    else await actualizarCuenta(db, id, r.data);
  } catch (error) {
    return fallo(error, valores);
  }
  // Caja la ve al cobrar.
  revalidatePath("/panel", "layout");
  return exito(id === null ? "Cuenta agregada." : "Cuenta guardada.");
}

export async function quitarCuentaAccion(id: number) {
  await exigirPermiso("ajustes:editar");
  await quitarCuenta(db, id);
  revalidatePath("/panel", "layout");
}
