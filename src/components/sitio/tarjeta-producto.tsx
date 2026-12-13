"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import type { ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";
import { coloresDe } from "./colores";
import { AbreFicha } from "./ficha";
import { Goteo } from "./goteo";

/**
 * El color de fondo sale de la fruta que protagoniza el producto, leída de
 * su nombre y su descripción: así un producto nuevo toma color solo.
 */
/**
 * Un producto de la carta: un bloque del color de su fruta con el borde de
 * arriba derretido, la foto real algo ladeada, nombre y precio. Al pasar
 * el mouse se endereza y se reproduce su video, si tiene uno. Si en
 * bodega falta algo básico para servirlo, dice «Por ahora no hay».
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
  // Le falta algo que no es básico: se vende igual, sin eso.
  const incompleto =
    !agotado && p.receta.some((r) => !r.basico && r.stock < r.cantidad);
  const enPromo = p.precioNormalCentavos > p.precioCentavos;
  const [fondo, chorro] = coloresDe(p);

  const reproducir = () => {
    if (sinVideo || agotado || !video.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    video.current.play().then(
      () => setJugando(true),
      // Si el mouse sale antes de que arranque, el navegador corta el
      // play() (AbortError): eso no significa que no haya video.
      (e: unknown) => {
        if (!(e instanceof DOMException && e.name === "AbortError"))
          setSinVideo(true);
      },
    );
  };
  const pausar = () => {
    video.current?.pause();
    setJugando(false);
  };

  return (
    <AbreFicha
      p={p}
      mediosUrl={mediosUrl}
      className="tarjeta-helado aparece"
      onPointerEnter={reproducir}
      onPointerLeave={pausar}
    >
      <article
        className="relative flex h-full flex-col overflow-hidden rounded-[2rem] pb-5 text-cacao shadow-[0_18px_32px_-18px_rgb(61_28_12/0.5),0_0_0_1px_rgb(61_28_12/0.06)]"
        style={{ backgroundColor: fondo }}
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
        <div className="relative mx-3 mt-[24%] aspect-square sm:mx-4 -rotate-2 overflow-hidden rounded-[1.5rem] bg-white/40 shadow-[0_14px_24px_-14px_rgb(61_28_12/0.55)] transition-[rotate,scale] duration-300 group-hover:rotate-0 group-hover:scale-[1.03]">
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
            <span className="absolute bottom-2 left-2 -rotate-3 rounded-full bg-cacao px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-leche sm:bottom-3 sm:left-3 sm:px-3 sm:py-1 sm:text-sm">
              Por ahora no hay
            </span>
          )}
          {incompleto && (
            <span className="absolute bottom-2 left-2 -rotate-3 rounded-full bg-amarillo px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-cacao sm:bottom-3 sm:left-3 sm:px-3 sm:py-1 sm:text-sm">
              Incompleto
            </span>
          )}
          {enPromo && !agotado && (
            <span className="absolute top-2 right-2 rotate-3 rounded-full bg-fucsia-700 px-2.5 py-0.5 text-xs font-bold whitespace-nowrap text-white sm:top-3 sm:right-3 sm:px-3 sm:py-1 sm:text-sm">
              {p.promocion?.etiqueta || "Promo"}
            </span>
          )}
        </div>
        <div className="mt-3 flex flex-1 flex-col gap-2 px-3.5 sm:mt-4 sm:px-5">
          <h3 className="text-lg leading-tight font-semibold [overflow-wrap:anywhere] sm:text-2xl">
            {p.nombre}
          </h3>
          <p className="mt-auto flex items-baseline gap-2 tabular-nums">
            <span className="rounded-full bg-white/80 px-2.5 py-0.5 text-base font-bold sm:px-3 sm:text-lg">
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
    </AbreFicha>
  );
}
