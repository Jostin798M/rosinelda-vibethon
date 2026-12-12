"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { AnilloTexto } from "./anillo";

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
 * el CSS, así que avanza aunque JavaScript todavía no haya llegado. Mientras, el
 * anillo de letras gira alrededor. Al terminar, el chocolate hace un
 * barrido con su borde ondulado hasta su lugar en el login y deja ver el
 * formulario, y el logo con sus letras viaja a su lugar exacto.
 */
export function CargaInicial({ logo }: { logo: string }) {
  // Al llegar cerrando sesión (sin carga completa) tampoco aparece: ya
  // está la capa de salida encima.
  const [visible, setVisible] = useState(
    () =>
      !yaSeMostro &&
      !(
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("saliendo-panel")
      ),
  );
  const [desvanecer, setDesvanecer] = useState(false);
  const logoCarga = useRef<HTMLDivElement>(null);
  const cortinaRef = useRef<HTMLDivElement>(null);
  const llenado = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!visible) return;
    yaSeMostro = true;
    let vigente = true;
    const inicio = performance.now();

    const salir = () => {
      const cortina = cortinaRef.current;
      const desde = logoCarga.current;
      const hacia = document.getElementById("logo-ingreso");
      const columna = hacia?.closest("aside");
      const quieto = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!cortina || !desde || !hacia || !columna || quieto) {
        setDesvanecer(true);
        setTimeout(() => setVisible(false), 400);
        return;
      }
      // El anillo de la carga se pone en el mismo ángulo que el del login,
      // para que las letras no salten al cambiar de uno a otro.
      const giroCarga = desde.querySelector("svg")?.getAnimations()[0];
      const giroLogin = hacia.parentElement
        ?.querySelector("svg")
        ?.getAnimations()[0];
      if (giroCarga && giroLogin) giroCarga.currentTime = giroLogin.currentTime;

      const opciones: KeyframeAnimationOptions = {
        duration: 950,
        easing: "cubic-bezier(0.65, 0, 0.35, 1)",
        fill: "forwards",
      };
      // Barrido: el chocolate se recoge con su borde ondulado hasta el
      // lugar de la columna (a la izquierda en computador, arriba en el
      // celular) y deja ver el formulario.
      const r = columna.getBoundingClientRect();
      const escritorio = matchMedia("(min-width: 1024px)").matches;
      cortina.animate(
        [
          { transform: "none" },
          {
            transform: escritorio
              ? `translateX(${r.width - window.innerWidth}px)`
              : `translateY(${r.height - window.innerHeight}px)`,
          },
        ],
        opciones,
      );
      // A la vez, el logo con sus letras viaja a su lugar exacto en el login.
      const a = desde.getBoundingClientRect();
      const b = hacia.getBoundingClientRect();
      const dx = b.left + b.width / 2 - (a.left + a.width / 2);
      const dy = b.top + b.height / 2 - (a.top + a.height / 2);
      desde
        .animate(
          [
            { transform: "none" },
            {
              transform: `translate(${dx}px, ${dy}px) scale(${b.width / a.width})`,
            },
          ],
          opciones,
        )
        .finished.then(() => setVisible(false));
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
      className={`carga-inicial fixed inset-0 z-[60] overflow-hidden transition-opacity duration-400 ${
        desvanecer ? "opacity-0" : ""
      }`}
    >
      {/* El chocolate: mismo borde ondulado que la columna del login. */}
      <div
        ref={cortinaRef}
        className="ingreso-cacao absolute inset-0 bg-cacao will-change-transform"
      />
      <div className="pointer-events-none absolute inset-0 grid place-items-center">
        <div
          ref={logoCarga}
          className="relative size-44 will-change-transform [container-type:size] sm:size-56 lg:size-64"
        >
          <AnilloTexto className="animate-[aparecer_600ms_var(--ease-suave)_200ms_both] text-leche/55" />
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
              className="rounded-full object-cover shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
