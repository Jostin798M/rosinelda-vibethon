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
      onClick={(e) => {
        // Al pulsar, el botón se ilumina con la luz del modo que viene:
        // cálida si se pasa a claro, fría (de luna) si se pasa a oscuro.
        const boton = e.currentTarget;
        boton.dataset.destello = oscuro ? "claro" : "oscuro";
        setTimeout(() => delete boton.dataset.destello, 1150);
        // Primero se enciende el botón y luego gotea el tema nuevo: la
        // transición de la página taparía el brillo si empezaran juntos.
        const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
        setTimeout(cambiarTema, quieto ? 0 : 280);
      }}
      aria-pressed={oscuro}
      aria-label="Modo oscuro"
      title={oscuro ? "Pasar a modo claro" : "Pasar a modo oscuro"}
      className={`boton-tema group size-11 shrink-0 place-items-center overflow-hidden rounded-full transition-[translate,background-color] active:translate-y-px ${className}`}
    >
      {/* Luna en claro, sol en oscuro: uno sale girando y el otro entra. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute size-5 transition-[rotate,scale,opacity] duration-500 ease-[var(--ease-rebote)] group-aria-pressed:scale-50 group-aria-pressed:-rotate-90 group-aria-pressed:opacity-0"
      >
        <g className="tema-luna">
          <path
            d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"
            fill="currentColor"
          />
        </g>
        {/* Estrellitas que titilan al pasar el mouse. */}
        <path
          className="tema-estrella"
          d="M18 3.2l.55 1.25L19.8 5l-1.25.55L18 6.8l-.55-1.25L16.2 5l1.25-.55Z"
          fill="currentColor"
        />
        <path
          className="tema-estrella tema-estrella-2"
          d="M21.3 8.6l.35.8.8.35-.8.35-.35.8-.35-.8-.8-.35.8-.35Z"
          fill="currentColor"
        />
      </svg>
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        className="absolute size-5 scale-50 rotate-90 opacity-0 transition-[rotate,scale,opacity] duration-500 ease-[var(--ease-rebote)] group-aria-pressed:scale-100 group-aria-pressed:rotate-0 group-aria-pressed:opacity-100"
      >
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        <g
          className="tema-rayos"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
