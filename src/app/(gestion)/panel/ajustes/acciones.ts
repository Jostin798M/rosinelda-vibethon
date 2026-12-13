"use server";

import { revalidatePath } from "next/cache";
import {
  esquemaDeSeccion,
  guardarAjustes,
  type SeccionFormulario,
} from "@/datos/ajustes";
import {
  cambiarActivaCaja,
  crearCaja,
  esquemaCaja,
  quitarCaja,
  renombrarCaja,
} from "@/datos/cajas";
import {
  actualizarCuenta,
  crearCuenta,
  esquemaCuenta,
  quitarCuenta,
} from "@/datos/cuentas-bancarias";
import {
  esquemaDeTextos,
  type GrupoTextos,
  guardarTextos,
} from "@/datos/textos-sitio";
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

/** Guarda una sección de Ajustes (solo sus campos). */
export async function guardarAjustesAccion(
  seccion: SeccionFormulario,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("ajustes:editar");
  const valores = textos(formData);
  const resultado = esquemaDeSeccion(seccion).safeParse(valores);
  if (!resultado.success) return falloDeValidacion(resultado.error, valores);
  try {
    await guardarAjustes(db, resultado.data);
  } catch (error) {
    return fallo(error, valores);
  }
  // El IVA y los datos del local se usan en todo el panel y en el sitio.
  revalidatePath("/", "layout");
  return exito(
    seccion === "impuestos"
      ? "Ajustes guardados. El IVA nuevo se aplica desde la próxima venta."
      : "Ajustes guardados.",
  );
}

/** Crea (id = null) o edita una cuenta bancaria. */
export async function guardarCuentaAccion(
  id: number | null,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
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
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  await quitarCuenta(db, id);
  revalidatePath("/panel", "layout");
}

/** Crea (id = null) o renombra una caja. */
export async function guardarCajaAccion(
  id: number | null,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  const valores = textos(formData);
  const r = esquemaCaja.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    if (id === null) await crearCaja(db, r.data.nombre);
    else await renombrarCaja(db, id, r.data.nombre);
  } catch (error) {
    return fallo(error, valores);
  }
  revalidatePath("/panel", "layout");
  return exito(id === null ? "Caja agregada." : "Nombre guardado.");
}

export async function cambiarActivaCajaAccion(
  id: number,
  activa: boolean,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  try {
    await cambiarActivaCaja(db, id, activa);
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel", "layout");
  return exito(activa ? "Caja activa." : "Caja pausada.");
}

export async function quitarCajaAccion(id: number): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  try {
    await quitarCaja(db, id);
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel", "layout");
  return exito("Caja quitada.");
}

/** Guarda los textos del sitio de un grupo (vacío = vuelve el original). */
export async function guardarTextosAccion(
  grupo: GrupoTextos,
  _previo: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("ajustes:editar");
  const valores = textos(formData);
  const resultado = esquemaDeTextos(grupo).safeParse(valores);
  if (!resultado.success) return falloDeValidacion(resultado.error, valores);
  try {
    await guardarTextos(db, resultado.data);
  } catch (error) {
    return fallo(error, valores);
  }
  revalidatePath("/", "layout");
  return exito("Textos guardados. Ya se ven en el sitio.");
}
