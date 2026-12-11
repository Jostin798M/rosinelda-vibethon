import { ImageResponse } from "next/og";
import { urlMedio } from "@/lib/medios";

// Ícono para la pantalla de inicio de iPhone: cuadrado y sin
// transparencia, porque iOS redondea las esquinas por su cuenta.
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function IconoApple() {
  return new ImageResponse(
    // biome-ignore lint/performance/noImgElement: ImageResponse solo acepta <img>
    <img
      src={urlMedio("sitio/icono-apple.png")}
      alt=""
      width={180}
      height={180}
    />,
    size,
  );
}
