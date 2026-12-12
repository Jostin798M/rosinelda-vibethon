"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

export type Producto = {
  nombre: string;
  descripcion: string;
  foto: string;
};

/** Cuánto se queda cada producto antes de pasar al siguiente. */
const DURACION = 6000;

/**
 * Vitrina del login en computador: la foto en arco va pasando por los
 * productos de la casa, con su nombre y descripción. Las miniaturas
 * permiten elegir uno; la activa lleva una barra que se llena hasta el
 * cambio. Se detiene con el cursor encima, con la pestaña oculta y si la
 * persona pidió reducir el movimiento.
 */
export function Vitrina({ productos }: { productos: Producto[] }) {
  const [actual, setActual] = useState(0);
  const [pausa, setPausa] = useState(false);
  const [quieto, setQuieto] = useState(false);

  useEffect(() => {
    const consulta = matchMedia("(prefers-reduced-motion: reduce)");
    setQuieto(consulta.matches);
    const alCambiar = () => setQuieto(consulta.matches);
    consulta.addEventListener("change", alCambiar);
    return () => consulta.removeEventListener("change", alCambiar);
  }, []);

  const avanza = !pausa && !quieto;

  // Se reinicia en cada cambio de producto (también al elegir uno a mano).
  // biome-ignore lint/correctness/useExhaustiveDependencies: actual reinicia el temporizador.
  useEffect(() => {
    if (!avanza) return;
    const t = setTimeout(() => {
      // Con la pestaña oculta no se avanza: al volver sigue donde iba.
      if (!document.hidden) setActual((i) => (i + 1) % productos.length);
    }, DURACION);
    return () => clearTimeout(t);
  }, [actual, avanza, productos.length]);

  const p = productos[actual];

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: el cursor encima solo pausa el cambio automático.
    <div
      className="flex min-h-0 flex-1 flex-col"
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
    >
      <figure className="my-8 flex min-h-0 flex-1 flex-col items-center justify-center">
        <div className="relative isolate aspect-[4/5] h-full max-h-[30rem] min-h-0 overflow-hidden rounded-t-[12rem] rounded-b-[2rem] bg-white/5">
          {productos.map((q, i) => (
            <Image
              key={q.foto}
              src={q.foto}
              alt={i === actual ? `${q.nombre} servida en el local` : ""}
              fill
              priority={i === 0}
              loading={i === 0 ? undefined : "eager"}
              quality={90}
              sizes="(min-width: 1024px) 32vw, 0px"
              className={`object-cover transition-opacity duration-700 ease-out ${
                i === actual
                  ? "animate-[acercar_7s_ease-out_both] opacity-100"
                  : "opacity-0"
              }`}
            />
          ))}
        </div>
        <figcaption
          key={actual}
          aria-live="polite"
          className="mt-6 max-w-xs animate-[aparecer_500ms_var(--ease-suave)_both] text-center"
        >
          <span className="block font-titulo text-2xl text-leche">
            {p.nombre}
          </span>
          <span className="mt-1 block text-sm leading-relaxed text-leche/70">
            {p.descripcion}
          </span>
        </figcaption>
      </figure>

      <div className="flex items-end justify-between gap-6 border-t border-white/10 pt-6">
        <ul className="flex gap-2 xl:gap-3" aria-label="Productos de la casa">
          {productos.map((q, i) => {
            const activo = i === actual;
            return (
              <li key={q.foto} className="w-14 xl:w-16">
                <button
                  type="button"
                  onClick={() => setActual(i)}
                  aria-pressed={activo}
                  aria-label={`Ver ${q.nombre}`}
                  className={`group block size-14 overflow-hidden xl:size-16 rounded-2xl ring-2 transition-[translate,box-shadow] duration-300 ${
                    activo
                      ? "-translate-y-1 ring-fucsia"
                      : "ring-white/10 hover:-translate-y-0.5 hover:ring-white/40"
                  }`}
                >
                  <Image
                    src={q.foto}
                    alt=""
                    width={64}
                    height={64}
                    quality={90}
                    sizes="128px"
                    className={`size-full object-cover transition-[scale,opacity] duration-300 group-hover:scale-110 ${
                      activo ? "" : "opacity-70 group-hover:opacity-100"
                    }`}
                  />
                </button>
                <span
                  aria-hidden
                  className="mt-2 block h-0.5 overflow-hidden rounded-full bg-white/10"
                >
                  {activo && (
                    <span
                      key={actual}
                      className="block h-full origin-left animate-[avance_6s_linear_both] rounded-full bg-fucsia"
                      style={{
                        animationPlayState: avanza ? "running" : "paused",
                        scale: quieto ? "1 1" : undefined,
                      }}
                    />
                  )}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="shrink-0 text-right text-sm leading-relaxed whitespace-nowrap text-leche/60">
          <span className="font-titulo text-base text-leche tabular-nums">
            {String(actual + 1).padStart(2, "0")}
          </span>{" "}
          / {String(productos.length).padStart(2, "0")}
          <span className="hidden xl:inline">
            <br />
            Desde 1988 en Ibarra
          </span>
        </p>
      </div>
    </div>
  );
}
