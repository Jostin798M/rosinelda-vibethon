import { ImageResponse } from "next/og";
import { urlMedio } from "@/lib/medios";

/**
 * Lo que se ve al compartir el enlace (WhatsApp, Facebook, X, etc.):
 * franja fucsia con el logo, el nombre y el eslogan, como la portada.
 */
export const alt = "Rosinelda · Heladería, frutería y cafetería en Ibarra";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** Fraunces negra, la letra de los títulos. Sin red, se usa la por defecto. */
async function fraunces() {
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=Fraunces:wght@900&text=RosineldaElpacrdbgIBARDESO%C2%B7%201988",
      { headers: { "User-Agent": "Mozilla/4.0" } },
    ).then((r) => r.text());
    const url = css.match(/src: url\((.+?)\)/)?.[1];
    if (!url) return null;
    return await fetch(url).then((r) => r.arrayBuffer());
  } catch {
    return null;
  }
}

export default async function Image() {
  const fuente = await fraunces();
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        gap: 56,
        padding: "0 90px",
        background: "#c0145f",
        color: "#fff8ee",
        position: "relative",
      }}
    >
      {/* Goteo de abajo */}
      <svg
        width="1200"
        height="120"
        viewBox="0 0 1200 120"
        aria-hidden="true"
        style={{ position: "absolute", left: 0, bottom: 0 }}
      >
        <path
          d="M0 120V70h140c0 0 10 40 40 40s38-40 38-40h260c0 0 6 30 34 30s32-30 32-30h330c0 0 8 46 46 46s44-46 44-46h236v50z"
          fill="#fff8ee"
        />
      </svg>
      {/* biome-ignore lint/performance/noImgElement: ImageResponse solo acepta <img>. */}
      <img
        src={urlMedio("sitio/logo-insignia.png")}
        width={300}
        height={300}
        alt=""
        style={{ borderRadius: 999, border: "10px solid #fff8ee" }}
      />
      <div style={{ display: "flex", flexDirection: "column" }}>
        <div
          style={{
            fontSize: 30,
            letterSpacing: 6,
            fontFamily: fuente ? "Fraunces" : undefined,
          }}
        >
          IBARRA · DESDE 1988
        </div>
        <div
          style={{
            fontSize: 120,
            lineHeight: 1,
            fontFamily: fuente ? "Fraunces" : undefined,
            marginTop: 12,
          }}
        >
          Rosinelda
        </div>
        <div
          style={{
            fontSize: 54,
            color: "#ffd84d",
            fontFamily: fuente ? "Fraunces" : undefined,
            marginTop: 8,
          }}
        >
          El placer de saborear
        </div>
      </div>
    </div>,
    {
      ...size,
      fonts: fuente
        ? [{ name: "Fraunces", data: fuente, weight: 900, style: "normal" }]
        : undefined,
    },
  );
}
