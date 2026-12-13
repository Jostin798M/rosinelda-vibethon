"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";
import { Goteo } from "./goteo";

/**
 * El color de fondo sale de la fruta que protagoniza el producto, leída de
 * su nombre y su descripción: así un producto nuevo toma color solo.
 */
const COLORES: [RegExp, string, string][] = [
  [/chocolate|brownie|caf[eé]|capuch|moka|cacao|oreo/i, "#e9cdb8", "#d4a888"],
  [/mora|uva|frambuesa|amor/i, "#e5d0f0", "#cca6e3"],
  [/fresa|frutilla|rosinelda|cereza|sand[ií]a/i, "#fbd0dc", "#f3a2ba"],
  [
    /maracuy|mango|pi[ñn]a|tropical|durazno|naranj|banan|papaya/i,
    "#fbe6a6",
    "#f4cf62",
  ],
  [/kiwi|lim[oó]n|guan[aá]bana|menta|aguacate/i, "#d4ecc4", "#b0d895"],
  [/coco|vainilla|leche|crema|queso|waffle|crepe/i, "#f6e3c4", "#e8cb95"],
];
const CELESTE: [string, string] = ["#cfe9f5", "#a3d3ec"];

/**
 * El color de la tarjeta sale de la fruta que protagoniza el producto,
 * leída de su nombre y su descripción (así un producto nuevo toma color
 * solo): [fondo, tono más intenso para el derretido de arriba].
 */
export function coloresDe(p: { nombre: string; descripcion: string | null }) {
  const texto = `${p.nombre} ${p.descripcion ?? ""}`;
  const c = COLORES.find(([re]) => re.test(texto));
  return c ? ([c[1], c[2]] as const) : CELESTE;
}

/**
 * Un producto de la carta: un bloque del color de su fruta con el borde de
 * arriba derretido, la foto real algo ladeada, nombre y precio. Al pasar
 * el mouse se endereza y se reproduce su video, si tiene uno. Si en
 * bodega no alcanza para servirlo, dice «Hoy no hay».
 */
export function TarjetaProducto({
  p,
  mediosUrl,
}: {
  p: ProductoDelSitio;
  mediosUrl: string;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [sinVideo, setSinVideo] = useState(false);
  const [jugando, setJugando] = useState(false);
  const agotado = p.estado === "agotado";
  const enPromo = p.precioNormalCentavos > p.precioCentavos;
  const [fondo, chorro] = coloresDe(p);

  const reproducir = () => {
    if (sinVideo || agotado || !video.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.current.play().then(
      () => setJugando(true),
      () => setSinVideo(true),
    );
  };
  const pausar = () => {
    video.current?.pause();
    setJugando(false);
  };

  return (
    <article
      className="tarjeta-helado aparece group relative flex flex-col overflow-hidden rounded-[2rem] pb-5 text-cacao shadow-[0_18px_32px_-18px_rgb(61_28_12/0.5),0_0_0_1px_rgb(61_28_12/0.06)]"
      style={{ backgroundColor: fondo }}
      onPointerEnter={reproducir}
      onPointerLeave={pausar}
    >
      <Goteo
        variante={p.id}
        color={chorro}
        hacia={fondo}
        sombra={false}
        quieto
        corto
        ancho={480}
        className="absolute inset-x-0 top-0"
      />
      <div className="relative mx-4 mt-[24%] aspect-square -rotate-2 overflow-hidden rounded-[1.5rem] bg-white/40 shadow-[0_14px_24px_-14px_rgb(61_28_12/0.55)] transition-[rotate,scale] duration-300 group-hover:rotate-0 group-hover:scale-[1.03]">
        {p.imagenUrl ? (
          <Image
            src={p.imagenUrl}
            alt={p.nombre}
            fill
            sizes="(min-width: 1024px) 22vw, 45vw"
            className={`object-cover ${agotado ? "grayscale-[.7]" : ""}`}
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-4 text-center font-titulo text-2xl text-cacao/70">
            {p.nombre}
          </span>
        )}
        {!sinVideo && !agotado && p.slug && (
          <video
            ref={video}
            src={`${mediosUrl}/videos/${p.slug}.mp4`}
            muted
            loop
            playsInline
            preload="none"
            aria-hidden
            onError={() => setSinVideo(true)}
            className={`absolute inset-0 size-full object-cover transition-opacity duration-300 ${jugando ? "opacity-100" : "opacity-0"}`}
          />
        )}
        {agotado && (
          <span className="absolute bottom-3 left-3 -rotate-3 rounded-full bg-cacao px-3 py-1 text-sm font-bold text-leche">
            Hoy no hay
          </span>
        )}
        {enPromo && !agotado && (
          <span className="absolute top-3 right-3 rotate-3 rounded-full bg-fucsia-700 px-3 py-1 text-sm font-bold text-white">
            {p.promocion?.etiqueta || "Promo"}
          </span>
        )}
      </div>
      <div className="mt-4 flex flex-1 flex-col gap-2 px-5">
        <h3 className="text-xl leading-tight font-semibold sm:text-2xl">
          {p.nombre}
        </h3>
        <p className="mt-auto flex items-baseline gap-2 tabular-nums">
          <span className="rounded-full bg-white/80 px-3 py-0.5 text-lg font-bold">
            {formatearDolares(p.precioCentavos)}
          </span>
          {enPromo && (
            <s className="text-sm text-cacao/75">
              {formatearDolares(p.precioNormalCentavos)}
            </s>
          )}
        </p>
      </div>
    </article>
  );
}
