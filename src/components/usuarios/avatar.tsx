/**
 * Fotos de perfil de la casa: en vez de una foto, cada persona elige un
 * dibujo de la heladería (cono, copa, paleta, café…). Se guarda el nombre
 * del dibujo en usuario.image. Sin dibujo, se muestran las iniciales.
 */

export const AVATARES = [
  { slug: "cono-fresa", nombre: "Cono de fresa", fondo: "#fde2ea" },
  { slug: "cono-chocolate", nombre: "Cono de chocolate", fondo: "#f3e1cf" },
  { slug: "copa", nombre: "Copa con cereza", fondo: "#fff1d6" },
  { slug: "paleta", nombre: "Paleta de mora", fondo: "#ece0f5" },
  { slug: "cupcake", nombre: "Cupcake", fondo: "#e2f3ee" },
  { slug: "dona", nombre: "Dona con grajeas", fondo: "#fbe6d8" },
  { slug: "cafe", nombre: "Café pasado", fondo: "#efe4d6" },
  { slug: "fresa", nombre: "Fresa", fondo: "#e5f4e3" },
  { slug: "batido", nombre: "Batido", fondo: "#e1eefb" },
  { slug: "sandia", nombre: "Sandía", fondo: "#fde4e4" },
  { slug: "waffle", nombre: "Waffle", fondo: "#fff0cf" },
  { slug: "pastel", nombre: "Pastel de cumpleaños", fondo: "#f7e3f0" },
] as const;

export type SlugAvatar = (typeof AVATARES)[number]["slug"];

export function esAvatar(
  valor: string | null | undefined,
): valor is SlugAvatar {
  return AVATARES.some((a) => a.slug === valor);
}

const CAFE = "#3d1c0c";
const BARQUILLO = "#e0a75e";
const BARQUILLO_OSCURO = "#b97a35";

function Cono({ bola }: { bola: string }) {
  return (
    <>
      <path d="M22 33h20L32 56Z" fill={BARQUILLO} />
      <path
        d="m25 37 11 5M24.5 41.5l9 4M27 34.5l12 6M37 36l-8 9M41 35l-10 12"
        stroke={BARQUILLO_OSCURO}
        strokeWidth="1.4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="25" r="11" fill={bola} />
      <path
        d="M21.5 30c2 2.5 4 1 5.5 3 1.5-2 3.5-.5 5-2 1.5 1.5 3.5 0 5 2 1.5-2 3.5-.5 5.5-3"
        fill={bola}
        stroke={bola}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="28" cy="21" r="2.4" fill="#fff" opacity=".55" />
    </>
  );
}

const DIBUJOS: Record<SlugAvatar, React.ReactNode> = {
  "cono-fresa": <Cono bola="#f06b95" />,
  "cono-chocolate": <Cono bola="#7a4325" />,
  copa: (
    <>
      <path d="M17 31h30c0 8-6.5 13-15 13S17 39 17 31Z" fill="#cde9f2" />
      <path d="M30 44h4v7h-4ZM24 51h16v3H24Z" fill="#a7d3e3" />
      <circle cx="25" cy="28" r="7" fill="#f6d48f" />
      <circle cx="39" cy="28" r="7" fill="#f06b95" />
      <circle cx="32" cy="22" r="7.5" fill="#fff6ea" />
      <path
        d="M32 15c1-4 3-6 6-7"
        stroke="#4f8a3c"
        strokeWidth="1.6"
        fill="none"
        strokeLinecap="round"
      />
      <circle cx="32" cy="14" r="3.6" fill="#d2224f" />
    </>
  ),
  paleta: (
    <>
      <rect x="29.5" y="38" width="5" height="17" rx="2.5" fill={BARQUILLO} />
      <path
        d="M21 20a11 11 0 0 1 22 0v18a3 3 0 0 1-3 3H24a3 3 0 0 1-3-3Z"
        fill="#8e3b8f"
      />
      <path
        d="M21 28c4 2 7-1 11 1s7-1 11 1v-3c-4-2-7 1-11-1s-7 1-11-1Z"
        fill="#b65bb3"
      />
      <circle cx="43" cy="17" r="4.5" fill="#ece0f5" />
      <path
        d="M25 18v8"
        stroke="#fff"
        strokeWidth="2"
        strokeLinecap="round"
        opacity=".45"
      />
    </>
  ),
  cupcake: (
    <>
      <path d="M20 36h24l-3 17H23Z" fill="#59b39a" />
      <path
        d="M25 36l1.5 17M32 36v17M39 36l-1.5 17"
        stroke="#3f8f78"
        strokeWidth="1.3"
      />
      <path
        d="M18 36c0-5 4-7 7-7 0-5 4-8 7-8s7 3 7 8c3 0 7 2 7 7Z"
        fill="#fff6ea"
      />
      <path
        d="M24 33h16"
        stroke="#f3c6d3"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="32" cy="18" r="3.6" fill="#d2224f" />
    </>
  ),
  dona: (
    <>
      <circle cx="32" cy="33" r="17" fill={BARQUILLO} />
      <path
        d="M16.5 30c1-8 8-13 15.5-13s14.5 5 15.5 13c-2 2-3 0-4.5 2s-3 .5-4.5 2-3 0-4.5 1.5S31 34 29.5 35.5 26.5 34 25 35s-3-1-4.5 0-2.5-1-4-5Z"
        fill="#f06b95"
      />
      <circle cx="32" cy="33" r="5.5" fill="#fbe6d8" />
      <path
        d="m22 24 2 1.5M27 20.5l.5 2.4M37 20.5l-1 2.2M42 24.5l-2.3 1M24 30.5l2-.8M40 30l-2.2-.6"
        stroke="#fff6ea"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M33 21.5l1.6 1.2M29.5 27l1.8-.6"
        stroke="#8fd3c1"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </>
  ),
  cafe: (
    <>
      <path
        d="M17 29h26v10a11 11 0 0 1-11 11h-4a11 11 0 0 1-11-11Z"
        fill="#fff6ea"
      />
      <path
        d="M43 32h3a5 5 0 0 1 0 10h-4"
        stroke="#fff6ea"
        strokeWidth="3.4"
        fill="none"
      />
      <ellipse cx="30" cy="29.5" rx="12" ry="2.6" fill="#6b3a1e" />
      <ellipse cx="31" cy="53" rx="17" ry="2.6" fill="#d8c3ab" />
      <path
        d="M25 22c-2-3 2-4 0-7M31 22c-2-3 2-4 0-7M37 22c-2-3 2-4 0-7"
        stroke={CAFE}
        strokeWidth="1.8"
        strokeLinecap="round"
        fill="none"
        opacity=".45"
      />
    </>
  ),
  fresa: (
    <>
      <path
        d="M32 54c-9-4-16-13-16-22 0-6 5-9 9-9 3 0 5 1.5 7 1.5s4-1.5 7-1.5c4 0 9 3 9 9 0 9-7 18-16 22Z"
        fill="#e23b5a"
      />
      <path
        d="M22 23c3 0 6 2 10 2s7-2 10-2c-1 3-4 5-10 5s-9-2-10-5Z"
        fill="#4f9a3c"
      />
      <path
        d="M32 24v-9"
        stroke="#4f9a3c"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g fill="#ffd9a0">
        <ellipse cx="25" cy="33" rx="1" ry="1.5" />
        <ellipse cx="32" cy="35" rx="1" ry="1.5" />
        <ellipse cx="39" cy="33" rx="1" ry="1.5" />
        <ellipse cx="27" cy="41" rx="1" ry="1.5" />
        <ellipse cx="36" cy="42" rx="1" ry="1.5" />
        <ellipse cx="31.5" cy="48" rx="1" ry="1.5" />
      </g>
    </>
  ),
  batido: (
    <>
      <path d="M21 26h22l-3 27H24Z" fill="#f4a7bd" />
      <path d="M22.5 37h19l-.6 5H23Z" fill="#fff6ea" opacity=".5" />
      <path
        d="M19 26c0-5 4-8 7-8 1-3 4-4 6-4s5 1 6 4c3 0 7 3 7 8Z"
        fill="#fff6ea"
      />
      <path
        d="M36 15 41 5"
        stroke="#2c7fb8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="31" cy="13" r="3.4" fill="#d2224f" />
    </>
  ),
  sandia: (
    <>
      <path d="M12 26a20 20 0 0 0 40 0Z" fill="#3f8f3c" />
      <path d="M15 26a17 17 0 0 0 34 0Z" fill="#cfeac2" />
      <path d="M17.5 26a14.5 14.5 0 0 0 29 0Z" fill="#ef4f62" />
      <g fill={CAFE}>
        <ellipse cx="25" cy="31" rx="1.2" ry="1.9" />
        <ellipse cx="32" cy="35" rx="1.2" ry="1.9" />
        <ellipse cx="39" cy="31" rx="1.2" ry="1.9" />
        <ellipse cx="29" cy="29" rx="1.1" ry="1.7" />
        <ellipse cx="35.5" cy="29" rx="1.1" ry="1.7" />
      </g>
    </>
  ),
  waffle: (
    <>
      <rect x="15" y="17" width="34" height="34" rx="7" fill={BARQUILLO} />
      <path
        d="M23.5 17v34M32 17v34M40.5 17v34M15 25.5h34M15 34h34M15 42.5h34"
        stroke={BARQUILLO_OSCURO}
        strokeWidth="2.2"
      />
      <path
        d="M27 21c4-3 10-3 13 1 2 3-1 6-6 6-3 0-4 2-8 1-3-1-2-6 1-8Z"
        fill="#fff6ea"
      />
      <circle cx="35" cy="20" r="3.2" fill="#d2224f" />
    </>
  ),
  pastel: (
    <>
      <path d="M16 34h32v17H16Z" fill="#f6d48f" />
      <path d="M16 41h32v3H16Z" fill="#f06b95" />
      <path
        d="M16 34c0-3 3-5 6-5h20c3 0 6 2 6 5-2 2-3 0-5 2s-3 0-5 2-3 0-5 2-3 0-5-1-3 1-5-1-3 0-7-4Z"
        fill="#fff6ea"
      />
      <rect x="30.5" y="17" width="3" height="11" rx="1.5" fill="#8fd3c1" />
      <path d="M32 9c3 3 3 6 0 7-3-1-3-4 0-7Z" fill="#f6b23c" />
    </>
  ),
};

function iniciales(nombre: string) {
  return nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");
}

/** Foto de perfil: el dibujo elegido, o las iniciales sobre fucsia. */
export function Avatar({
  avatar,
  nombre,
  className = "size-10 text-sm",
}: {
  avatar: string | null | undefined;
  nombre: string;
  /** Tamaño (y, para las iniciales, el tamaño de letra). */
  className?: string;
}) {
  const a = AVATARES.find((x) => x.slug === avatar);
  if (!a) {
    return (
      <span
        aria-hidden="true"
        className={`grid shrink-0 place-items-center rounded-full bg-fucsia-700 font-bold text-white ${className}`}
      >
        {iniciales(nombre)}
      </span>
    );
  }
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 64 64"
      className={`shrink-0 rounded-full ${className}`}
    >
      <circle cx="32" cy="32" r="32" fill={a.fondo} />
      {DIBUJOS[a.slug]}
    </svg>
  );
}
