"use client";

import { useEffect } from "react";

/** Lo mínimo de la Navigation API que usamos (aún no está en todos los tipos de TS). */
type Navegacion = EventTarget & { currentEntry: { index: number } | null };
type EventoNavegar = Event & {
  navigationType: "push" | "replace" | "reload" | "traverse";
  destination: { index: number };
};

/**
 * Los botones Atrás y Adelante del navegador no activan las transiciones
 * de React (lo evita a propósito para restaurar scroll y formularios).
 *
 * Para que esas navegaciones también se animen, este componente detecta
 * la dirección y la marca en <html data-historial="volver|avanzar"> por
 * un momento. Los bloques con la clase `entrada` de la pantalla que
 * aparece se arman entonces desde ese lado (ver globals.css).
 *
 * Usa la Navigation API; si el navegador no la tiene, asume «volver»,
 * que es lo más común.
 */
export function HistorialAnimado() {
  useEffect(() => {
    const raiz = document.documentElement;
    let temporizador: ReturnType<typeof setTimeout> | undefined;

    const marcar = (direccion: "volver" | "avanzar") => {
      raiz.dataset.historial = direccion;
      clearTimeout(temporizador);
      temporizador = setTimeout(() => delete raiz.dataset.historial, 1200);
    };

    const navegacion = (window as Window & { navigation?: Navegacion })
      .navigation;
    if (navegacion) {
      const alNavegar = (evento: Event) => {
        const e = evento as EventoNavegar;
        if (e.navigationType !== "traverse") return;
        const actual = navegacion.currentEntry?.index ?? 0;
        marcar(e.destination.index < actual ? "volver" : "avanzar");
      };
      navegacion.addEventListener("navigate", alNavegar);
      return () => {
        navegacion.removeEventListener("navigate", alNavegar);
        clearTimeout(temporizador);
      };
    }

    const alRetroceder = () => marcar("volver");
    window.addEventListener("popstate", alRetroceder);
    return () => {
      window.removeEventListener("popstate", alRetroceder);
      clearTimeout(temporizador);
    };
  }, []);

  return null;
}
