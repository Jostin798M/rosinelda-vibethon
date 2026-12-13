import { type HandleUploadBody, handleUpload } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import {
  CARPETA_RECURSOS,
  MAXIMO_IMAGEN_RECURSO,
  MAXIMO_VIDEO,
  TIPOS_VIDEO,
} from "@/lib/recursos-sitio";
import { autorizarApi } from "@/lib/sesion";

/**
 * Permiso para subir un archivo directo del navegador a Vercel Blob (los
 * videos pesan demasiado para pasar por el servidor). Solo administración,
 * solo imágenes y videos, solo en la carpeta de recursos del sitio.
 */
export async function POST(request: Request): Promise<NextResponse> {
  const { error } = await autorizarApi("ajustes:editar");
  if (error) return error as NextResponse;
  const body = (await request.json()) as HandleUploadBody;
  try {
    const respuesta = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (ruta) => {
        if (!ruta.startsWith(`${CARPETA_RECURSOS}/`))
          throw new Error("Carpeta no permitida.");
        const esVideo = /\.(mp4|webm)$/i.test(ruta);
        return {
          allowedContentTypes: esVideo
            ? [...TIPOS_VIDEO]
            : ["image/webp", "image/jpeg", "image/png", "image/avif"],
          maximumSizeInBytes: esVideo ? MAXIMO_VIDEO : MAXIMO_IMAGEN_RECURSO,
          addRandomSuffix: true,
        };
      },
    });
    return NextResponse.json(respuesta);
  } catch (e) {
    return NextResponse.json(
      { error: e instanceof Error ? e.message : "No se pudo subir." },
      { status: 400 },
    );
  }
}
