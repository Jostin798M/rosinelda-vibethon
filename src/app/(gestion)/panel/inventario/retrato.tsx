import Image from "next/image";

/**
 * Imagen de una tarjeta del inventario. Si hay foto real, la muestra; si
 * no, un recuadro con la inicial en la tipografía de la marca y el color
 * del grupo. No se inventan fotos.
 */
const TONO = {
  fucsia: "bg-fucsia-50 text-fucsia-700",
  amarillo: "bg-amarillo/25 text-chocolate",
  celeste: "bg-celeste/25 text-azul",
  chocolate: "bg-chocolate/10 text-chocolate",
  verde: "bg-verde/10 text-verde",
  crema: "bg-crema-300/70 text-chocolate-700",
} as const;

export type Tono = keyof typeof TONO;

export function Retrato({
  nombre,
  imagenUrl,
  tono = "crema",
  ajuste = "cubrir",
  apagado = false,
  bajo = false,
}: {
  nombre: string;
  imagenUrl: string | null;
  tono?: Tono;
  /** «cubrir» para fotos de producto; «contener» para recortes sin fondo. */
  ajuste?: "cubrir" | "contener";
  apagado?: boolean;
  /** Formato más bajo (2:1), para listas largas como la bodega. */
  bajo?: boolean;
}) {
  return (
    <span
      className={`relative block overflow-hidden ${bajo ? "aspect-[2/1]" : "aspect-[4/3]"} ${TONO[tono]} ${apagado ? "grayscale" : ""}`}
    >
      {imagenUrl ? (
        <Image
          src={imagenUrl}
          alt=""
          fill
          sizes="(min-width: 1280px) 18rem, (min-width: 640px) 33vw, 50vw"
          className={`transition-transform duration-500 ease-(--ease-suave) group-hover:scale-[1.04] ${
            ajuste === "cubrir" ? "object-cover" : "object-contain p-3"
          }`}
        />
      ) : (
        <span
          aria-hidden
          className={`absolute inset-0 grid place-items-center font-titulo italic opacity-80 ${bajo ? "text-5xl" : "text-6xl"}`}
        >
          {nombre
            .replace(/^(Helado de |Salsa de )/i, "")
            .charAt(0)
            .toUpperCase()}
        </span>
      )}
    </span>
  );
}
