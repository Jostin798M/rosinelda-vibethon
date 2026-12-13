import type { TipoRecurso } from "@/db/esquema";

/**
 * Lugares del sitio donde administración puede cambiar la imagen o el
 * video desde Ajustes › Imágenes y videos. Si un lugar no tiene nada
 * elegido, se usa lo original (el video de siempre o fotos de la carta).
 */
export const LUGARES = {
  "video-portada": {
    tipo: "video",
    etiqueta: "Video de la portada",
    ayuda: "Vertical (4:5), corto y sin sonido: se repite sin parar.",
  },
  "poster-portada": {
    tipo: "imagen",
    etiqueta: "Imagen mientras carga el video",
    ayuda: "Si no eliges una, se usa la foto del más pedido de la semana.",
  },
  "nosotros-1": {
    tipo: "imagen",
    etiqueta: "Foto 1 de «Nosotros»",
    ayuda: "Las tres fotos tipo polaroid. Sin elegir, salen fotos de la carta.",
  },
  "nosotros-2": { tipo: "imagen", etiqueta: "Foto 2 de «Nosotros»" },
  "nosotros-3": { tipo: "imagen", etiqueta: "Foto 3 de «Nosotros»" },
} as const satisfies Record<
  string,
  { tipo: TipoRecurso; etiqueta: string; ayuda?: string }
>;

export type Lugar = keyof typeof LUGARES;
export const LISTA_LUGARES = Object.keys(LUGARES) as Lugar[];

/** Carpeta de Blob para lo que se sube aquí. */
export const CARPETA_RECURSOS = "subidas/sitio";
export const MAXIMO_VIDEO = 60 * 1024 * 1024;
export const MAXIMO_IMAGEN_RECURSO = 4 * 1024 * 1024;
export const TIPOS_VIDEO = ["video/mp4", "video/webm"] as const;
