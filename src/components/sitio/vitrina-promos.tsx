"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import type { ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";
import { AbreFicha } from "./ficha";
import { Goteo } from "./goteo";

export type PromoVitrina = {
  id: number;
  titulo: string;
  etiqueta: string | null;
  descripcion: string | null;
  /** Lo que va en el sello: «−15 %» o «$2,75». */
  sello: { arriba: string; abajo: string };
  antesCentavos: number | null;
  ahoraCentavos: number | null;
  imagen: string | null;
  colores: readonly [string, string];
  /** Frutas recortadas que la acompañan (de la carpeta de marca). */
  frutas: [string, string];
  producto: ProductoDelSitio | null;
};

/**
 * Las promociones como una vitrina: una lámina grande por promoción, del
 * color de su fruta, con la foto del producto como polaroid, un sello con
 * el descuento y el precio. Se pasan con las flechas o deslizando; no se
 * mueven solas (menos estímulo).
 */
export function VitrinaPromos({
  promos,
  mediosUrl,
}: {
  promos: PromoVitrina[];
  mediosUrl: string;
}) {
  const pista = useRef<HTMLDivElement>(null);
  const [actual, setActual] = useState(0);

  // Cuál se ve, según el desplazamiento (sirve también al deslizar).
  useEffect(() => {
    const el = pista.current;
    if (!el) return;
    const alMover = () =>
      setActual(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener("scroll", alMover, { passive: true });
    return () => el.removeEventListener("scroll", alMover);
  }, []);

  const ir = (i: number) => {
    const el = pista.current;
    if (!el) return;
    const n = (i + promos.length) % promos.length;
    el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" });
  };

  const varias = promos.length > 1;

  return (
    <div className="relative">
      {varias && (
        <p className="absolute -top-14 right-0 font-semibold tabular-nums text-chocolate-700">
          {actual + 1} / {promos.length}
        </p>
      )}
      <div
        ref={pista}
        className="sin-barra flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-[2.5rem]"
      >
        {promos.map((p, _i) => (
          <div key={p.id} className="w-full shrink-0 snap-center">
            <Lamina p={p} mediosUrl={mediosUrl} />
          </div>
        ))}
      </div>

      {varias && (
        <div className="mt-5 flex items-center justify-center gap-4">
          <Flecha lado="anterior" onClick={() => ir(actual - 1)} />
          <div className="flex gap-2">
            {promos.map((p, i) => (
              <button
                key={p.id}
                type="button"
                onClick={() => ir(i)}
                aria-label={`Ver ${p.titulo}`}
                aria-current={i === actual}
                className="h-2.5 w-2.5 rounded-full bg-chocolate/25 transition-[width,background-color] aria-[current=true]:w-7 aria-[current=true]:bg-fucsia-700"
              />
            ))}
          </div>
          <Flecha lado="siguiente" onClick={() => ir(actual + 1)} />
        </div>
      )}
    </div>
  );
}

function Lamina({ p, mediosUrl }: { p: PromoVitrina; mediosUrl: string }) {
  const [fondo, chorro] = p.colores;
  const contenido = (
    <article
      className="relative overflow-hidden rounded-[2.5rem] text-cacao"
      style={{ backgroundColor: fondo }}
    >
      <Goteo
        variante={p.id}
        color={chorro}
        hacia={fondo}
        sombra={false}
        quieto
        corto
        ancho={900}
        className="absolute inset-x-0 top-0"
      />
      {/* Escena: la foto y las frutas */}
      <div className="relative grid h-64 place-items-center sm:h-80 lg:h-96">
        <Image
          src={`${mediosUrl}/sitio/${p.frutas[0]}.webp`}
          alt=""
          width={160}
          height={160}
          className="pointer-events-none absolute top-[22%] left-[6%] w-16 -rotate-12 drop-shadow-lg sm:w-28 lg:left-[12%]"
        />
        <Image
          src={`${mediosUrl}/sitio/${p.frutas[1]}.webp`}
          alt=""
          width={160}
          height={160}
          className="pointer-events-none absolute right-[6%] bottom-[12%] w-14 rotate-12 drop-shadow-lg sm:w-24 lg:right-[14%]"
        />
        <div className="relative mt-8 aspect-square w-40 rotate-2 overflow-hidden rounded-[1.75rem] border-[6px] border-white bg-white/50 shadow-[0_24px_40px_-20px_rgb(61_28_12/0.6)] sm:w-56 lg:w-64">
          {p.imagen ? (
            <Image
              src={p.imagen}
              alt={p.producto?.nombre ?? p.titulo}
              fill
              sizes="(min-width: 1024px) 16rem, 14rem"
              className="object-cover"
            />
          ) : (
            <span className="grid h-full place-items-center px-4 text-center font-titulo text-2xl">
              {p.titulo}
            </span>
          )}
        </div>
        {/* Sello del descuento */}
        <div className="absolute top-[18%] right-[8%] grid size-20 rotate-12 place-items-center rounded-full bg-fucsia-700 text-center text-white shadow-[0_10px_20px_-8px_rgb(0_0_0/0.4)] ring-4 ring-white/60 sm:size-28 lg:right-[24%]">
          <span className="leading-none">
            <span className="block font-titulo text-2xl font-black sm:text-4xl">
              {p.sello.arriba}
            </span>
            <span className="mt-0.5 block text-[0.65rem] font-bold tracking-wide uppercase sm:text-xs">
              {p.sello.abajo}
            </span>
          </span>
        </div>
      </div>

      {/* Texto */}
      <div className="flex flex-col gap-4 bg-white/55 px-6 py-6 sm:flex-row sm:items-end sm:justify-between sm:px-10">
        <div className="min-w-0">
          {p.etiqueta && (
            <p className="mb-2 inline-block -rotate-2 rounded-full bg-cacao px-3 py-0.5 text-sm font-bold text-leche">
              {p.etiqueta}
            </p>
          )}
          <h3 className="text-[clamp(1.9rem,4vw,2.75rem)] leading-none font-black [font-variation-settings:'SOFT'_100]">
            {p.titulo}
          </h3>
          {p.descripcion && (
            <p className="mt-2 max-w-xl text-chocolate-700">{p.descripcion}</p>
          )}
        </div>
        {p.ahoraCentavos !== null && (
          <p className="flex shrink-0 items-baseline gap-2 tabular-nums">
            {p.antesCentavos !== null && p.antesCentavos > p.ahoraCentavos && (
              <s className="text-chocolate-600">
                {formatearDolares(p.antesCentavos)}
              </s>
            )}
            <span className="rounded-full bg-white px-4 py-1.5 font-titulo text-3xl font-black text-fucsia-texto">
              {formatearDolares(p.ahoraCentavos)}
            </span>
          </p>
        )}
      </div>
    </article>
  );
  // Si es de un producto, tocarla abre su ficha (ingredientes y video).
  return p.producto ? (
    <AbreFicha p={p.producto} mediosUrl={mediosUrl}>
      {contenido}
    </AbreFicha>
  ) : (
    contenido
  );
}

function Flecha({
  lado,
  onClick,
}: {
  lado: "anterior" | "siguiente";
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        lado === "anterior" ? "Promoción anterior" : "Promoción siguiente"
      }
      className="grid size-12 place-items-center rounded-full bg-papel text-chocolate shadow-[0_6px_14px_-6px_rgb(61_28_12/0.45)] transition-transform hover:scale-105 active:scale-95"
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        className={`size-5 ${lado === "anterior" ? "rotate-180" : ""}`}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M4 10h12m-5-5 5 5-5 5" />
      </svg>
    </button>
  );
}
