"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

/**
 * Solo la primera carga completa de la página (sin caché, recarga o
 * enlace directo) muestra la pantalla de carga. Si se llega navegando
 * dentro de la app (por ejemplo, al cerrar sesión) ya está todo cargado.
 */
let yaSeMostro = false;

/** Lo mínimo que se muestra, para que el llenado se alcance a ver. */
const MINIMO_MS = 1100;

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Pantalla de carga del ingreso: el logo en blanco y negro se llena de
 * color desde abajo, con borde ondulado como chocolate que sube, a medida
 * que carga la página (fuentes, imágenes, scripts); el llenado lo mueve
 * el CSS, así que avanza aunque JavaScript todavía no haya llegado. Al terminar, el logo
 * viaja a su lugar en el login (transición de vista compartida).
 */
export function CargaInicial({ logo }: { logo: string }) {
  const [visible, setVisible] = useState(() => !yaSeMostro);
  const [desvanecer, setDesvanecer] = useState(false);
  const logoCarga = useRef<HTMLDivElement>(null);
  const llenado = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    yaSeMostro = true;
    let vigente = true;
    const inicio = performance.now();

    const salir = () => {
      const desde = logoCarga.current;
      const hacia = document.getElementById("logo-ingreso");
      const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || !desde || !hacia || quieto) {
        setDesvanecer(true);
        setTimeout(() => setVisible(false), 400);
        return;
      }
      // El logo de la carga y el del login comparten nombre: el navegador
      // lo hace viajar de uno a otro mientras la capa se desvanece.
      desde.style.viewTransitionName = "logo-carga";
      document.documentElement.classList.add("saliendo-carga");
      const transicion = document.startViewTransition(() => {
        flushSync(() => setVisible(false));
        hacia.style.viewTransitionName = "logo-carga";
      });
      transicion.finished.finally(() => {
        hacia.style.viewTransitionName = "";
        document.documentElement.classList.remove("saliendo-carga");
      });
    };

    const cargada =
      document.readyState === "complete"
        ? Promise.resolve()
        : new Promise<void>((r) =>
            window.addEventListener("load", () => r(), { once: true }),
          );

    Promise.all([cargada, document.fonts?.ready]).then(async () => {
      const falta = MINIMO_MS - (performance.now() - inicio);
      if (falta > 0) await espera(falta);
      if (!vigente) return;
      // El CSS venía llenando solo; se termina desde donde iba.
      const capa = llenado.current;
      if (capa) {
        const actual = getComputedStyle(capa).getPropertyValue("--p");
        capa.style.setProperty("--desde", actual || "0.85");
        capa.dataset.lleno = "";
      }
      // Que se vea lleno un momento antes de viajar.
      await espera(550);
      if (vigente) salir();
    });

    return () => {
      vigente = false;
    };
  }, [visible]);

  if (!visible) return null;

  return (
    // biome-ignore lint/a11y/useSemanticElements: es una capa a pantalla completa con bloques adentro; <output> es para contenido en línea.
    <div
      role="status"
      aria-label="Cargando el ingreso del personal"
      className={`carga-inicial fixed inset-0 z-[60] grid place-items-center bg-cacao transition-opacity duration-400 ${
        desvanecer ? "opacity-0" : ""
      }`}
    >
      <div
        ref={logoCarga}
        className="relative size-44 [container-type:size] sm:size-56 lg:size-64"
      >
        <Image
          src={logo}
          alt=""
          fill
          priority
          quality={90}
          sizes="16rem"
          className="rounded-full object-cover grayscale"
        />
        <div ref={llenado} className="carga-llenado absolute inset-0">
          <Image
            src={logo}
            alt=""
            fill
            priority
            quality={90}
            sizes="16rem"
            className="rounded-full object-cover"
          />
        </div>
      </div>
    </div>
  );
}
