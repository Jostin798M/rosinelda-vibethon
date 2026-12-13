"use server";

import { revalidatePath } from "next/cache";
import { imagenDelFormulario } from "@/datos/medios";
import {
  cambiarActivaPublicacion,
  crearPublicacion,
  descargarImagen,
  leerVistaPrevia,
  quitarPublicacion,
  redDe,
  tipoDe,
  type VistaPrevia,
} from "@/datos/publicaciones";
import { db } from "@/db";
import type { TipoPublicacion } from "@/db/esquema";
import { type EstadoAccion, exito, fallo } from "@/lib/acciones";
import { deDiaDeEcuador } from "@/lib/fechas";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso } from "@/lib/sesion";

function refrescar() {
  revalidatePath("/panel/ajustes/publicaciones");
  revalidatePath("/", "layout");
}

/** Lee la vista previa de un enlace (no guarda nada). */
export async function vistaPreviaAccion(
  enlace: string,
): Promise<
  | { ok: true; vista: VistaPrevia }
  | { ok: false; mensaje: string; tipo?: TipoPublicacion }
> {
  await exigirPermiso("ajustes:editar");
  try {
    return { ok: true, vista: await leerVistaPrevia(enlace) };
  } catch (error) {
    const r = fallo(error);
    // Aunque no haya vista previa, el enlace ya dice si es un video.
    let tipo: TipoPublicacion | undefined;
    try {
      const { url, red } = redDe(enlace);
      tipo = tipoDe(red, url);
    } catch {}
    return {
      ok: false,
      mensaje: r.mensaje ?? "No se pudo leer el enlace.",
      tipo,
    };
  }
}

/**
 * Publica en el sitio. La imagen es la que se subió a mano o, si no, la
 * de la vista previa (se descarga y se copia a nuestro almacenamiento).
 */
export async function publicarAccion(
  _p: EstadoAccion,
  f: FormData,
): Promise<EstadoAccion> {
  await exigirPermiso("ajustes:editar");
  try {
    const { url, red } = redDe(String(f.get("url") ?? ""));
    const texto =
      String(f.get("texto") ?? "")
        .trim()
        .slice(0, 600) || null;
    const dia = String(f.get("fecha") ?? "");
    const publicadaEn = deDiaDeEcuador(dia) ?? new Date();
    const subida = imagenDelFormulario(f);
    const origen = String(f.get("imagenOrigen") ?? "");
    if (!subida && !origen)
      return {
        ok: false,
        mensaje: "Falta la imagen: súbela a mano.",
        vez: Date.now(),
      };
    const imagen = subida ?? (await descargarImagen(origen));
    const pedido = String(f.get("tipo") ?? "");
    // Las historias no se publican (piden sesión y caducan).
    const tipo =
      (["foto", "video", "galeria"] as const).find((t) => t === pedido) ??
      tipoDe(red, url);
    const otras = f
      .getAll("otras")
      .filter((x): x is File => x instanceof File && x.size > 0);
    await crearPublicacion(db, {
      red,
      url: url.href,
      imagen,
      tipo,
      otras,
      texto,
      publicadaEn,
    });
  } catch (error) {
    return fallo(error);
  }
  refrescar();
  return exito("Publicada. Ya aparece en el sitio.");
}

export async function activarPublicacionAccion(id: number, activa: boolean) {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  await cambiarActivaPublicacion(db, id, activa);
  refrescar();
}

export async function quitarPublicacionAccion(id: number) {
  idsValidos(id);
  await exigirPermiso("ajustes:editar");
  await quitarPublicacion(db, id);
  refrescar();
}
