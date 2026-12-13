import Image from "next/image";
import type { Red, TipoPublicacion } from "@/db/esquema";
import { CarruselRedes } from "./carrusel-redes";
import { GaleriaRed } from "./galeria-red";
import { IconoRed, NOMBRE_RED } from "./iconos-redes";

type Publicacion = {
  id: number;
  red: Red;
  url: string;
  imagenUrl: string;
  tipo: TipoPublicacion;
  imagenes: string[] | null;
  texto: string | null;
  publicadaEn: Date;
};

const NOMBRE = NOMBRE_RED;
const TAMANOS = "(min-width: 480px) 17rem, 78vw";
const ETIQUETA: Record<TipoPublicacion, string> = {
  foto: "Foto",
  video: "Video",
  galeria: "Galería",
  historia: "Historia",
};
const ACCION: Record<TipoPublicacion, string> = {
  foto: "Ver publicación",
  video: "Ver video",
  galeria: "Ver publicación",
  historia: "Ver historia",
};

/**
 * «En nuestras redes»: las últimas publicaciones que administración
 * agregó con su enlace. Sección tranquila a propósito: sin movimiento,
 * solo la tarjeta se levanta un poco al pasar el mouse.
 */
export function EnRedes({
  publicaciones,
  perfiles,
}: {
  publicaciones: Publicacion[];
  perfiles: { red: Red; url: string }[];
}) {
  if (publicaciones.length === 0) return null;
  return (
    <section
      id="redes"
      aria-labelledby="titulo-redes"
      className="mx-auto max-w-6xl scroll-mt-16 px-5 py-14"
    >
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <h2
          id="titulo-redes"
          className="text-[clamp(2.4rem,5vw,3.6rem)] leading-none font-black [font-variation-settings:'SOFT'_100]"
        >
          En nuestras <em className="text-fucsia-texto">redes</em>
        </h2>
        {perfiles.length > 0 && (
          <div className="flex items-center gap-3">
            <p className="text-sm font-semibold text-chocolate-600">Síguenos</p>
            <ul className="flex gap-2">
              {perfiles.map((p) => (
                <li key={p.red}>
                  <a
                    href={p.url}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Rosinelda en ${NOMBRE[p.red]}`}
                    title={NOMBRE[p.red]}
                    className="grid size-11 place-items-center rounded-full bg-fucsia-fondo text-leche transition-[rotate,background-color] duration-200 hover:rotate-[-8deg] hover:bg-fucsia-700"
                  >
                    <IconoRed red={p.red} className="size-5" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <CarruselRedes>
        <ul className="mx-auto flex w-max gap-5">
          {publicaciones.map((p) => {
            const alt = p.texto
              ? p.texto.slice(0, 120)
              : `Publicación en ${NOMBRE[p.red]}`;
            const fotos = [p.imagenUrl, ...(p.imagenes ?? [])];
            return (
              <li
                key={p.id}
                className="w-[min(78vw,17rem)] shrink-0 snap-start"
              >
                <article className="group relative h-full overflow-hidden rounded-3xl bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08),0_18px_30px_-24px_rgb(61_28_12/0.5)] transition-transform duration-300 hover:-translate-y-1">
                  <div className="relative aspect-[4/5] bg-chocolate/5">
                    {p.tipo === "galeria" && fotos.length > 1 ? (
                      <GaleriaRed fotos={fotos} alt={alt} sizes={TAMANOS} />
                    ) : (
                      <Image
                        src={p.imagenUrl}
                        alt={alt}
                        fill
                        sizes={TAMANOS}
                        className="object-cover"
                      />
                    )}
                    {p.tipo === "video" && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 grid place-items-center"
                      >
                        <span className="grid size-16 place-items-center rounded-full bg-chocolate/60 text-leche ring-2 ring-leche/80 transition-transform duration-300 group-hover:scale-110">
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 24 24"
                            className="ml-1 size-7"
                            fill="currentColor"
                          >
                            <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" />
                          </svg>
                        </span>
                      </span>
                    )}
                    {p.tipo !== "foto" && (
                      <span className="pointer-events-none absolute top-3 left-3 z-[2] rounded-full bg-papel/90 px-2.5 py-1 text-xs font-semibold text-chocolate">
                        {ETIQUETA[p.tipo]}
                      </span>
                    )}
                  </div>
                  <div className="space-y-2 p-4">
                    <p className="text-xs font-semibold tracking-[0.12em] text-fucsia-texto uppercase">
                      {NOMBRE[p.red]} ·{" "}
                      {p.publicadaEn.toLocaleDateString("es-EC", {
                        day: "numeric",
                        month: "long",
                        timeZone: "America/Guayaquil",
                      })}
                    </p>
                    {p.texto && (
                      <p className="line-clamp-3 text-chocolate-700">
                        {p.texto}
                      </p>
                    )}
                    {/* El enlace cubre toda la tarjeta; las flechas de la galería van encima. */}
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener"
                      className="block text-sm font-semibold text-chocolate-600 underline-offset-4 group-hover:underline after:absolute after:inset-0 after:rounded-3xl"
                    >
                      {ACCION[p.tipo]}
                      <span className="sr-only"> en {NOMBRE[p.red]}</span>
                    </a>
                  </div>
                </article>
              </li>
            );
          })}
        </ul>
      </CarruselRedes>
    </section>
  );
}
