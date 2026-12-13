import Image from "next/image";
import type { Red } from "@/db/esquema";

type Publicacion = {
  id: number;
  red: Red;
  url: string;
  imagenUrl: string;
  texto: string | null;
  publicadaEn: Date;
};

const NOMBRE: Record<Red, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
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
          <p className="flex flex-wrap gap-2">
            {perfiles.map((p) => (
              <a
                key={p.red}
                href={p.url}
                target="_blank"
                rel="noopener"
                className="inline-flex h-10 items-center rounded-full border-2 border-chocolate/15 px-4 text-sm font-semibold transition-colors hover:border-chocolate/50"
              >
                Síguenos en {NOMBRE[p.red]}
              </a>
            ))}
          </p>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-4">
        {publicaciones.map((p) => (
          <li key={p.id}>
            <a
              href={p.url}
              target="_blank"
              rel="noopener"
              className="group block h-full overflow-hidden rounded-3xl bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08),0_18px_30px_-24px_rgb(61_28_12/0.5)] transition-transform duration-300 hover:-translate-y-1"
            >
              <div className="relative aspect-[4/5]">
                <Image
                  src={p.imagenUrl}
                  alt={
                    p.texto
                      ? p.texto.slice(0, 120)
                      : `Publicación en ${NOMBRE[p.red]}`
                  }
                  fill
                  sizes="(min-width: 1024px) 18rem, (min-width: 480px) 50vw, 100vw"
                  className="object-cover"
                />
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
                  <p className="line-clamp-3 text-chocolate-700">{p.texto}</p>
                )}
                <p className="text-sm font-semibold text-chocolate-600 underline-offset-4 group-hover:underline">
                  Ver publicación
                </p>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
