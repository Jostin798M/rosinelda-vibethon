"use server";

import { revalidatePath } from "next/cache";
import {
  crearMesa,
  dividirMesa,
  editarMesa,
  quitarMesa,
  unirMesa,
  volverAUsarMesa,
} from "@/datos/mesas";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo } from "@/lib/acciones";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

function datosMesa(formData: FormData) {
  return {
    nombre: String(formData.get("nombre") ?? ""),
    capacidad: Number(formData.get("capacidad")),
  };
}

export async function crearMesaAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("mesas:gestionar");
  try {
    await crearMesa(db, datosMesa(formData));
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel/caja", "layout");
  return exito("Mesa creada.");
}

/** Una acción por mesa: el botón que se toca dice qué hacer. */
export async function operarMesaAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("mesas:gestionar");
  const operacion = String(formData.get("operacion"));
  let mensaje: string;
  try {
    switch (operacion) {
      case "guardar":
        await editarMesa(db, id, datosMesa(formData));
        mensaje = "Guardado.";
        break;
      case "dividir2":
      case "dividir3":
        await dividirMesa(db, id, operacion === "dividir2" ? 2 : 3);
        mensaje = "Mesa dividida.";
        break;
      case "unir":
        await unirMesa(db, id);
        mensaje = "Mesa unida otra vez.";
        break;
      case "quitar":
        await quitarMesa(db, id);
        mensaje = "Mesa quitada.";
        break;
      case "volver":
        await volverAUsarMesa(db, id);
        mensaje = "La mesa vuelve a estar en uso.";
        break;
      default:
        return fallo(new Error(`Operación desconocida: ${operacion}`));
    }
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel/caja", "layout");
  return exito(mensaje);
}
