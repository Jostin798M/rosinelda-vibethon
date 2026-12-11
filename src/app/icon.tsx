import { ImageResponse } from "next/og";
import { urlMedio } from "@/lib/medios";

// Favicon: el helado del logo oficial sobre su círculo fucsia. Se genera
// en el build a partir de la imagen en Vercel Blob (el repo no guarda
// imágenes). El logo completo no se lee a 32 px; el helado sí.
export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icono() {
  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: ImageResponse solo acepta <img>
    <img src={urlMedio("sitio/icono.png")} alt="" width={512} height={512} />,
    size,
  );
}
