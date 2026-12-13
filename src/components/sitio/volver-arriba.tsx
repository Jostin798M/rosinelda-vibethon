"use client";

import { useEffect, useState } from "react";

/**
 * Un caramelo envuelto que aparece al bajar por la página y te sube de
 * vuelta, deslizándose. Al pasar el mouse se menea como si lo
 * desenvolvieran.
 */
export function VolverArriba() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cuadro = 0;
    const revisar = () => {
      cancelAnimationFrame(cuadro);
      cuadro = requestAnimationFrame(() => setVisible(window.scrollY > 700));
    };
    revisar();
    window.addEventListener("scroll", revisar, { passive: true });
    return () => {
      cancelAnimationFrame(cuadro);
      window.removeEventListener("scroll", revisar);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Volver arriba"
      title="Volver arriba"
      tabIndex={visible ? 0 : -1}
      onClick={() => {
        const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
        window.scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" });
      }}
      className={`caramelo fixed right-4 bottom-5 z-50 grid size-16 place-items-center rounded-full sm:size-20 bg-crema/90 shadow-[0_14px_30px_-12px_rgb(61_28_12/0.55),0_0_0_1px_rgb(61_28_12/0.08)] backdrop-blur-sm transition-[opacity,scale,translate] duration-500 ease-[cubic-bezier(0.3,1.5,0.5,1)] sm:right-6 sm:bottom-6 ${visible ? "scale-100 opacity-100" : "pointer-events-none translate-y-6 scale-50 opacity-0"}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 120 70"
        className="caramelo-dulce w-12 -rotate-[24deg] sm:w-16"
      >
        {/* Puntas torcidas del envoltorio */}
        <path
          d="M30 35 L4 14 Q0 35 4 56 Z"
          fill="var(--color-amarillo)"
          stroke="#3d1c0c"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M90 35 L116 14 Q120 35 116 56 Z"
          fill="var(--color-amarillo)"
          stroke="#3d1c0c"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M10 22 L20 33 M10 48 L20 37 M110 22 L100 33 M110 48 L100 37"
          stroke="#3d1c0c"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        {/* Caramelo */}
        <ellipse
          cx="60"
          cy="35"
          rx="32"
          ry="24"
          fill="#e81f76"
          stroke="#3d1c0c"
          strokeWidth="3"
        />
        <path
          d="M42 16 Q52 35 42 54 M60 11 Q70 35 60 59 M78 16 Q88 35 78 54"
          stroke="#fff7ec"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          opacity="0.9"
        />
        <ellipse cx="48" cy="24" rx="7" ry="4" fill="#fff" opacity="0.55" />
      </svg>
      <span
        aria-hidden="true"
        className="absolute -top-2 rounded-full bg-cacao px-2 py-0.5 text-[0.7rem] font-bold text-leche"
      >
        Arriba
      </span>
    </button>
  );
}
