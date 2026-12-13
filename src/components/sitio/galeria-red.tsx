"use client";

import Image from "next/image";
import { useRef, useState } from "react";

/**
 * Las fotos de una galería de redes dentro de su tarjeta: se deslizan con
 * el dedo o con las flechas. Las flechas van por encima del enlace de la
 * tarjeta, así que pasar fotos no abre la publicación.
 */
export function GaleriaRed({
  fotos,
  alt,
  sizes,
}: {
  fotos: string[];
  alt: string;
  sizes: string;
}) {
  const tira = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  const ir = (i: number) => {
    const el = tira.current;
    if (!el) return;
    const destino = (i + fotos.length) % fotos.length;
    el.scrollTo({ left: destino * el.clientWidth, behavior: "smooth" });
  };

  return (
    <div className="absolute inset-0 z-[1]">
      <div
        ref={tira}
        onScroll={(e) =>
          setActual(
            Math.round(
              e.currentTarget.scrollLeft / e.currentTarget.clientWidth,
            ),
          )
        }
        className="flex size-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]"
      >
        {fotos.map((f, i) => (
          <div key={f} className="relative size-full shrink-0 snap-center">
            <Image
              src={f}
              alt={i === 0 ? alt : `${alt} (foto ${i + 1})`}
              fill
              sizes={sizes}
              className="object-cover"
            />
          </div>
        ))}
      </div>
      <p className="absolute top-3 right-3 z-10 rounded-full bg-chocolate/75 px-2.5 py-1 text-xs font-semibold text-leche tabular-nums">
        <span className="sr-only">Foto </span>
        {actual + 1}/{fotos.length}
      </p>
      {(["anterior", "siguiente"] as const).map((lado) => (
        <button
          key={lado}
          type="button"
          aria-label={`Foto ${lado}`}
          onClick={() => ir(actual + (lado === "anterior" ? -1 : 1))}
          className={`absolute top-1/2 z-10 grid size-9 -translate-y-1/2 place-items-center rounded-full bg-papel/90 text-chocolate shadow transition-opacity hover:bg-papel focus-visible:opacity-100 sm:opacity-0 sm:group-hover:opacity-100 ${lado === "anterior" ? "left-2" : "right-2"}`}
        >
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className={`size-5 ${lado === "anterior" ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="m9 6 6 6-6 6" />
          </svg>
        </button>
      ))}
    </div>
  );
}
