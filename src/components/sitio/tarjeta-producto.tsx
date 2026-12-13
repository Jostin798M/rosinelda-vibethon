"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";

/**
 * Un producto de la carta: foto real, nombre y precio. Al pasar el mouse
 * (o al tocar en el celular) se reproduce su video, si tiene uno. Si en
 * bodega no alcanza para servirlo, dice «Hoy no hay».
 */
export function TarjetaProducto({
  p,
  mediosUrl,
  grande = false,
}: {
  p: ProductoDelSitio;
  mediosUrl: string;
  grande?: boolean;
}) {
  const video = useRef<HTMLVideoElement>(null);
  const [sinVideo, setSinVideo] = useState(false);
  const [jugando, setJugando] = useState(false);
  const agotado = p.estado === "agotado";
  const enPromo = p.precioNormalCentavos > p.precioCentavos;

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
      className="group flex flex-col"
      onPointerEnter={reproducir}
      onPointerLeave={pausar}
    >
      <div
        className={`aparece relative overflow-hidden rounded-[1.75rem] bg-crema-200 ${grande ? "aspect-[4/5]" : "aspect-square"}`}
      >
        {p.imagenUrl ? (
          <Image
            src={p.imagenUrl}
            alt={p.nombre}
            fill
            sizes={
              grande
                ? "(min-width: 1024px) 40vw, 90vw"
                : "(min-width: 1024px) 22vw, 45vw"
            }
            className={`object-cover transition-[scale,filter] duration-500 ease-out group-hover:scale-[1.04] ${agotado ? "grayscale-[.7]" : ""}`}
          />
        ) : (
          <span className="absolute inset-0 grid place-items-center px-4 text-center font-titulo text-2xl text-chocolate-600">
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
          <span className="absolute bottom-3 left-3 rounded-full bg-chocolate px-3 py-1 text-sm font-semibold text-crema">
            Hoy no hay
          </span>
        )}
        {enPromo && !agotado && (
          <span className="absolute top-3 left-3 rounded-full bg-fucsia-700 px-3 py-1 text-sm font-semibold text-white">
            {p.promocion?.etiqueta || "En promoción"}
          </span>
        )}
      </div>
      <div className="mt-3 flex items-baseline justify-between gap-3 px-1">
        <h3
          className={`font-titulo leading-tight ${grande ? "text-3xl" : "text-lg"}`}
        >
          {p.nombre}
        </h3>
        <p className="shrink-0 text-right tabular-nums">
          {enPromo && (
            <s className="mr-1.5 text-sm text-chocolate-600">
              {formatearDolares(p.precioNormalCentavos)}
            </s>
          )}
          <span className={`font-semibold ${enPromo ? "text-fucsia-700" : ""}`}>
            {formatearDolares(p.precioCentavos)}
          </span>
        </p>
      </div>
      {grande && p.descripcion && (
        <p className="mt-2 px-1 text-chocolate-600">{p.descripcion}</p>
      )}
    </article>
  );
}
