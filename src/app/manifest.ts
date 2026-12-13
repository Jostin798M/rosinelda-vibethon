import type { MetadataRoute } from "next";

/**
 * Para agregar el panel a la pantalla de inicio del teléfono (en iPhone,
 * es lo que permite recibir avisos). Abre directo en el panel.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Rosinelda",
    short_name: "Rosinelda",
    description: "Heladería Rosinelda, Ibarra.",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    background_color: "#fdf6ec",
    theme_color: "#3d1c0c",
    icons: [
      { src: "/icon", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon", sizes: "180x180", type: "image/png" },
    ],
  };
}
