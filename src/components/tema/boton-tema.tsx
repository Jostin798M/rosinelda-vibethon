"use client";

import { useSyncExternalStore } from "react";

type Tema = "claro" | "oscuro";

function leer(): Tema {
  return document.documentElement.dataset.tema === "oscuro"
    ? "oscuro"
    : "claro";
}

function suscribir(avisar: () => void) {
  const observador = new MutationObserver(avisar);
  observador.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-tema"],
  });
  return () => observador.disconnect();
}

/**
 * Cambia entre claro y oscuro. El tema nuevo no aparece de golpe ni en un
 * círculo: baja desde arriba con un borde que chorrea, como helado que se
 * derrite (View Transitions + una máscara, ver .derritiendo en globals.css).
 */
export function cambiarTema() {
  const siguiente: Tema = leer() === "oscuro" ? "claro" : "oscuro";
  const aplicar = () => {
    document.documentElement.dataset.tema = siguiente;
    try {
      localStorage.setItem("tema", siguiente);
    } catch {}
  };
  const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!document.startViewTransition || quieto) {
    aplicar();
    return;
  }
  const html = document.documentElement;
  html.classList.add("derritiendo");
  const transicion = document.startViewTransition(aplicar);
  transicion.finished.finally(() => html.classList.remove("derritiendo"));
}

export function BotonTema({ className = "" }: { className?: string }) {
  const tema = useSyncExternalStore(suscribir, leer, () => "claro" as Tema);
  const oscuro = tema === "oscuro";
  return (
    <button
      type="button"
      onClick={cambiarTema}
      aria-pressed={oscuro}
      aria-label="Modo oscuro"
      title={oscuro ? "Pasar a modo claro" : "Pasar a modo oscuro"}
      className={`group size-11 shrink-0 place-items-center overflow-hidden rounded-full transition-[translate,background-color] active:translate-y-px ${className}`}
    >
      {/* Luna en claro, sol en oscuro: uno sale girando y el otro entra. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute size-5 transition-[rotate,scale,opacity] duration-500 ease-[var(--ease-rebote)] group-aria-pressed:scale-50 group-aria-pressed:-rotate-90 group-aria-pressed:opacity-0"
      >
        <path
          d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
          fill="currentColor"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute size-5 scale-50 rotate-90 opacity-0 transition-[rotate,scale,opacity] duration-500 ease-[var(--ease-rebote)] group-aria-pressed:scale-100 group-aria-pressed:rotate-0 group-aria-pressed:opacity-100"
      >
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <g stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
