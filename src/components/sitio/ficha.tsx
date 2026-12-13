"use client";

import Image from "next/image";
import { type ReactNode, useRef } from "react";
import type { ProductoDelSitio } from "@/datos/sitio";
import { formatearDolares } from "@/lib/dinero";
import { coloresDe } from "./colores";
import { Goteo } from "./goteo";
import { AgregarAlPedido } from "./pedido-whatsapp";

/**
 * Envuelve algo (una tarjeta de la carta, una promoción) para que al
 * tocarlo se abra la ficha del producto: foto o video, descripción,
 * precio e ingredientes, leídos de la receta real. Si en bodega se acabó
 * algún ingrediente que puede faltar, avisa con qué va hoy sin él.
 *
 * Es un <dialog> nativo: se cierra con Escape, con la X o tocando fuera.
 */
export function AbreFicha({
  p,
  mediosUrl,
  className = "",
  onPointerEnter,
  onPointerLeave,
  children,
}: {
  p: ProductoDelSitio;
  mediosUrl: string;
  className?: string;
  /** El botón que abre la ficha tapa al hijo: el hover se escucha aquí. */
  onPointerEnter?: () => void;
  onPointerLeave?: () => void;
  children: ReactNode;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [fondo, chorro] = coloresDe(p);
  const agotado = p.estado === "agotado";
  const enPromo = p.precioNormalCentavos > p.precioCentavos;
  const faltan = p.receta.filter((r) => !r.basico && r.stock < r.cantidad);

  const abrir = () => {
    dialogo.current?.showModal();
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      video.current?.play().catch(() => {});
  };
  const cerrar = () => {
    video.current?.pause();
    dialogo.current?.close();
  };

  return (
    <div
      className={`group relative ${className}`}
      onPointerEnter={onPointerEnter}
      onPointerLeave={onPointerLeave}
    >
      {children}
      <button
        type="button"
        onClick={abrir}
        className="absolute inset-0 z-10 cursor-pointer rounded-[2rem] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-fucsia-texto"
      >
        <span className="sr-only">Ver detalles de {p.nombre}</span>
      </button>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: tocar fuera cierra; con teclado cierra Escape (diálogo nativo) */}
      <dialog
        ref={dialogo}
        aria-label={p.nombre}
        onClick={(e) => {
          if (e.target === e.currentTarget) cerrar();
        }}
        onClose={() => video.current?.pause()}
        className="ficha m-auto w-[min(34rem,calc(100vw-1.5rem))] overflow-hidden rounded-[2.25rem] p-0 text-cacao shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-cacao/55 backdrop:backdrop-blur-sm"
        style={{ backgroundColor: fondo }}
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto">
          <div className="relative">
            <div className="relative aspect-[4/3] bg-white/40">
              {p.imagenUrl && (
                <Image
                  src={p.imagenUrl}
                  alt={p.nombre}
                  fill
                  sizes="34rem"
                  className="object-cover"
                />
              )}
              {p.slug && (
                <video
                  ref={video}
                  src={`${mediosUrl}/videos/${p.slug}.mp4`}
                  muted
                  loop
                  playsInline
                  preload="none"
                  aria-hidden
                  onError={(e) => e.currentTarget.remove()}
                  className="absolute inset-0 size-full object-cover"
                />
              )}
            </div>
            <Goteo
              variante={p.id + 7}
              color={fondo}
              hacia={chorro}
              sombra={false}
              ancho={560}
              className="absolute inset-x-0 -bottom-px rotate-180"
            />
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar"
              className="absolute top-3 right-3 grid size-11 place-items-center rounded-full bg-white/90 text-xl font-bold shadow-md transition-[rotate] hover:rotate-90"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path
                  d="M4 4l12 12M16 4L4 16"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          <div className="px-6 pt-2 pb-7 sm:px-8">
            <p className="text-sm font-bold tracking-[0.18em] uppercase opacity-70">
              {p.categoria}
            </p>
            <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h2 className="text-[clamp(2rem,6vw,2.75rem)] leading-none font-black [font-variation-settings:'SOFT'_100]">
                {p.nombre}
              </h2>
              <p className="flex items-baseline gap-2 tabular-nums">
                {enPromo && (
                  <s className="opacity-70">
                    {formatearDolares(p.precioNormalCentavos)}
                  </s>
                )}
                <span className="rounded-full bg-white/85 px-3 py-1 font-titulo text-2xl font-black">
                  {formatearDolares(p.precioCentavos)}
                </span>
              </p>
            </div>
            {p.descripcion && <p className="mt-3 text-lg">{p.descripcion}</p>}

            {agotado ? (
              <p className="mt-5 rounded-2xl bg-cacao px-4 py-3 font-semibold text-leche">
                Por ahora no lo tenemos
                {p.limitante ? `: falta ${p.limitante.toLowerCase()}` : ""}.
                Vuelve a la carta apenas lo repongamos.
              </p>
            ) : (
              faltan.length > 0 && (
                <p className="mt-5 rounded-2xl bg-white/70 px-4 py-3 font-semibold">
                  Por ahora va sin {lista(faltan.map((f) => f.nombre))}, hasta
                  que {faltan.length === 1 ? "lo" : "los"} repongamos.
                </p>
              )
            )}

            {!agotado && (
              <AgregarAlPedido
                p={{
                  id: p.id,
                  nombre: p.nombre,
                  precioCentavos: p.precioCentavos,
                  // Lo tradicional llega hecho: no se le quita nada.
                  ...(p.categoriaSlug !== "tradicional"
                    ? {
                        receta: p.receta.map((r) => ({
                          id: r.insumoId,
                          nombre: r.nombre,
                        })),
                      }
                    : {}),
                }}
              />
            )}

            {/* Solo si dice algo: lo tradicional llega hecho (su «receta» es
                el mismo producto) y un solo ingrediente no es una receta. */}
            {p.receta.length > 1 && p.categoriaSlug !== "tradicional" && (
              <>
                <h3 className="mt-6 font-sans text-base font-bold">
                  Cómo está hecho
                </h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {p.receta.map((r) => (
                    <li
                      key={r.insumoId}
                      className={`rounded-full px-3.5 py-1.5 font-semibold ${!r.basico && r.stock < r.cantidad ? "bg-white/40 line-through opacity-60" : "bg-white/80"}`}
                    >
                      {r.nombre}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        </div>
      </dialog>
    </div>
  );
}

/** «barquillos», «barquillos y banano», «a, b y c». */
function lista(nombres: string[]) {
  const n = nombres.map((x) => x.toLowerCase());
  return n.length <= 1
    ? (n[0] ?? "")
    : `${n.slice(0, -1).join(", ")} y ${n.at(-1)}`;
}
