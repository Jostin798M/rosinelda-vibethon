"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Fila deslizable de publicaciones, casi de borde a borde de la pantalla.
 * Si caben todas, van centradas y quietas. Si no, los bordes se difuminan con una
 * máscara, como si las tarjetas salieran del fondo: el izquierdo solo
 * cuando ya se avanzó y el derecho solo si queda algo por ver.
 */
export function CarruselRedes({ children }: { children: React.ReactNode }) {
  const fila = useRef<HTMLDivElement>(null);
  const [bordes, setBordes] = useState({ inicio: false, fin: false });

  const medir = useCallback(() => {
    const el = fila.current;
    if (!el) return;
    const inicio = el.scrollLeft > 8;
    const fin = el.scrollLeft + el.clientWidth < el.scrollWidth - 8;
    // Solo cambia el estado si cambió algo: si no, cada render volvería a medir.
    setBordes((b) =>
      b.inicio === inicio && b.fin === fin ? b : { inicio, fin },
    );
  }, []);

  useEffect(() => {
    medir();
    window.addEventListener("resize", medir);
    return () => window.removeEventListener("resize", medir);
  }, [medir]);

  const mover = (lado: 1 | -1) =>
    fila.current?.scrollBy({
      left: lado * fila.current.clientWidth * 0.8,
      behavior: "smooth",
    });

  // Ancho del difuminado: generoso, para que la tarjeta se desvanezca
  // poco a poco en vez de cortarse.
  const ancho = "clamp(2.5rem, 9vw, 8rem)";
  const mascara = `linear-gradient(to right, ${bordes.inicio ? "transparent" : "#000"}, #000 ${ancho}, #000 calc(100% - ${ancho}), ${bordes.fin ? "transparent" : "#000"})`;

  return (
    <div className="relative">
      <div
        ref={fila}
        onScroll={medir}
        style={{ maskImage: mascara, WebkitMaskImage: mascara }}
        className="mx-[calc(50%-50vw+1rem)] snap-x snap-mandatory scroll-px-3 overflow-x-auto px-3 py-3 [scrollbar-width:none] sm:mx-[calc(50%-50vw+clamp(1.5rem,4vw,4rem))]"
      >
        {children}
      </div>
      {(bordes.inicio || bordes.fin) && (
        <div className="mt-4 flex justify-center gap-3">
          {([-1, 1] as const).map((lado) => (
            <button
              key={lado}
              type="button"
              disabled={lado === -1 ? !bordes.inicio : !bordes.fin}
              onClick={() => mover(lado)}
              aria-label={
                lado === -1 ? "Publicaciones anteriores" : "Más publicaciones"
              }
              className="grid size-12 place-items-center rounded-full bg-papel text-chocolate shadow-[0_0_0_1px_rgb(61_28_12/0.1)] transition-colors hover:bg-fucsia-700 hover:text-white disabled:opacity-40 disabled:hover:bg-papel disabled:hover:text-chocolate"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={`size-5 ${lado === -1 ? "rotate-180" : ""}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
