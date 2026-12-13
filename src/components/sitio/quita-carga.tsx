"use client";

import { useEffect } from "react";

/**
 * Quita la pantalla de carga (ver CargaInicial) cuando la página terminó
 * de cargar: mínimo 1 s desde que empezó y máximo 5 s la primera vez de
 * la sesión; después, mínimo 0,3 s y máximo 1,2 s. Si la pantalla no
 * se está mostrando (visita repetida o llegada sin recargar), no hace nada.
 */
export function QuitaCarga() {
  useEffect(() => {
    const h = document.documentElement;
    if (h.dataset.carga !== "mostrando") return;
    // La primera vez de la sesión, carga completa; después, rápida.
    const rapida = h.dataset.cargaRapida === "1";
    let hecho = false;
    let salida = 0;
    let quitar = 0;
    const fin = () => {
      if (hecho) return;
      hecho = true;
      // Mínimo 1 s desde que empezó a cargar la página.
      const espera = Math.max(0, (rapida ? 300 : 1000) - performance.now());
      salida = window.setTimeout(() => {
        h.dataset.carga = "saliendo";
        try {
          sessionStorage.setItem("sitio-visto", "1");
        } catch {}
        quitar = window.setTimeout(
          () => {
            h.dataset.carga = "lista";
          },
          rapida ? 500 : 950,
        );
      }, espera);
    };
    if (document.readyState === "complete") fin();
    else window.addEventListener("load", fin, { once: true });
    const tope = window.setTimeout(fin, rapida ? 1200 : 5000);
    return () => {
      window.removeEventListener("load", fin);
      window.clearTimeout(tope);
      window.clearTimeout(salida);
      window.clearTimeout(quitar);
    };
  }, []);

  return null;
}
