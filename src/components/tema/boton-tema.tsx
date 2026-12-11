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
      role="switch"
      aria-checked={oscuro}
      onClick={cambiarTema}
      className={`group flex items-center gap-3 text-sm font-semibold ${className}`}
    >
      {/* Interruptor: la bolita es una bola de helado, vainilla o chocolate. */}
      <span
        aria-hidden
        className="relative h-7 w-12 shrink-0 rounded-full bg-white/15 shadow-[inset_0_1px_3px_rgb(0_0_0/0.35)] transition-colors group-aria-checked:bg-fucsia"
      >
        <span className="absolute top-1 left-1 size-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff_0,#f7e8bd_45%,#e9d39a_100%)] shadow-[0_2px_4px_rgb(0_0_0/0.3)] transition-[translate,background] duration-500 ease-[var(--ease-rebote)] group-aria-checked:translate-x-5 group-aria-checked:bg-[radial-gradient(circle_at_35%_30%,#a06a4c_0,#6b3a22_50%,#4a2615_100%)]" />
      </span>
      Modo oscuro
    </button>
  );
}
