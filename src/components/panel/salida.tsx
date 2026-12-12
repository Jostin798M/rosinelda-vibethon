"use client";

import Image from "next/image";
import { useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import { AnilloTexto } from "@/app/(gestion)/ingresar/anillo";
import { aquietarTransiciones } from "@/components/movimiento/quieta";

const CURVA = "cubic-bezier(0.65, 0, 0.35, 1)";
const escritorio = () => matchMedia("(min-width: 1024px)").matches;
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Cuánto se recoge el chocolate para medir lo que la barra o la columna. */
function recorrido(r: DOMRect) {
  return escritorio()
    ? `translateX(${r.right - window.innerWidth}px)`
    : `translateY(${r.bottom - window.innerHeight}px)`;
}

/** Transformaciones para llevar `el` hasta el rectángulo `otro` (o traerlo). */
function viaje(el: HTMLElement, otro: DOMRect, haciaOtro: boolean) {
  const a = el.getBoundingClientRect();
  const dx = otro.left + otro.width / 2 - (a.left + a.width / 2);
  const dy = otro.top + otro.height / 2 - (a.top + a.height / 2);
  const lejos = `translate(${dx}px, ${dy}px) scale(${otro.width / a.width})`;
  return haciaOtro ? ["none", lejos] : [lejos, "none"];
}

/** Espera a que el login esté en pantalla y su logo quieto (máx. 10 s). */
async function loginListo() {
  const limite = performance.now() + 10_000;
  while (performance.now() < limite) {
    const logo = document.getElementById("logo-ingreso");
    if (logo && logo.getBoundingClientRect().width > 0) {
      // Su animación de llegada termina debajo del chocolate.
      await Promise.all(logo.getAnimations().map((a) => a.finished));
      return logo;
    }
    await espera(50);
  }
  return null;
}

function CapaSalida({
  logo,
  nombre,
  navegado,
  alTerminar,
}: {
  logo: string;
  nombre: string;
  navegado: Promise<void>;
  alTerminar: () => void;
}) {
  const cortina = useRef<HTMLDivElement>(null);
  const marca = useRef<HTMLDivElement>(null);
  const textos = useRef<HTMLDivElement>(null);

  // Mientras la capa está encima no se ve ninguna barra de desplazamiento:
  // si no, al final asomaba la de la página que se deja (un corte).
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.add("sesion-cambiando");
    return () => raiz.classList.remove("sesion-cambiando");
  }, []);

  useLayoutEffect(() => {
    const telon = cortina.current;
    const logoCapa = marca.current;
    if (!telon || !logoCapa) return;
    const opciones: KeyframeAnimationOptions = {
      duration: 900,
      easing: CURVA,
      fill: "backwards",
    };
    const anillo = logoCapa.querySelector("svg");

    // 1. La barra del panel se extiende hasta cubrir la pantalla y el logo
    //    pequeño viaja al centro; el chocolate toma el color del login.
    const logoPanel = document.getElementById("logo-panel");
    const barra = logoPanel?.closest("aside");
    if (logoPanel && barra) {
      const color = getComputedStyle(telon).backgroundColor;
      telon.animate(
        {
          transform: [recorrido(barra.getBoundingClientRect()), "none"],
          backgroundColor: [getComputedStyle(barra).backgroundColor, color],
        },
        opciones,
      );
      logoCapa.animate(
        {
          transform: viaje(logoCapa, logoPanel.getBoundingClientRect(), false),
        },
        opciones,
      );
      anillo?.animate(
        { opacity: [0, 1] },
        { duration: 500, delay: 450, fill: "backwards" },
      );
    }

    // 2. Cuando el login está listo, el chocolate se barre hasta su
    //    columna (con sus ondas) y el logo viaja a su lugar.
    let vigente = true;
    navegado.then(loginListo).then(async (hacia) => {
      const columna = hacia?.closest("aside");
      if (!vigente) return;
      if (!hacia || !columna) {
        alTerminar();
        return;
      }
      const giroLogin = hacia.parentElement
        ?.querySelector("svg")
        ?.getAnimations()[0];
      const giro = anillo?.getAnimations()[0];
      if (giro && giroLogin) giro.currentTime = giroLogin.currentTime;
      const salida: KeyframeAnimationOptions = {
        duration: 900,
        delay: 150,
        easing: CURVA,
        fill: "forwards",
      };
      textos.current?.animate(
        { opacity: [1, 0], translate: ["0 0", "0 10px"] },
        { duration: 250, fill: "forwards" },
      );
      telon.classList.remove("sin-ola");
      telon.animate(
        { transform: ["none", recorrido(columna.getBoundingClientRect())] },
        salida,
      );
      await logoCapa.animate(
        { transform: viaje(logoCapa, hacia.getBoundingClientRect(), true) },
        salida,
      ).finished;
      alTerminar();
    });
    return () => {
      vigente = false;
    };
  }, [navegado, alTerminar]);

  return (
    <div
      className="fixed inset-0 z-[60] overflow-hidden"
      aria-hidden="true"
      // Con nombre propio, la capa queda encima durante la transición de
      // vista del cambio de página (ver globals.css).
      style={{ viewTransitionName: "capa-sesion" }}
    >
      <div
        ref={cortina}
        className="ingreso-cacao sin-ola absolute inset-0 bg-cacao will-change-transform"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-leche">
        <div
          ref={marca}
          className="relative size-36 will-change-transform sm:size-48 lg:size-56"
        >
          <AnilloTexto className="text-leche/55" />
          <Image
            src={logo}
            alt=""
            fill
            quality={90}
            sizes="14rem"
            className="rounded-full object-cover shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)]"
          />
        </div>
        <div
          ref={textos}
          className="animate-[aparecer_500ms_var(--ease-suave)_700ms_both] text-center"
        >
          <p className="mt-14 font-titulo text-4xl sm:text-5xl">
            Hasta pronto
            {nombre && (
              <>
                , <em className="text-fucsia">{nombre}</em>
              </>
            )}
          </p>
          <p className="mt-10 flex items-center justify-center gap-2 text-sm text-leche/50">
            Cerrando tu sesión
            <span aria-hidden="true" className="flex gap-1">
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-1.5 animate-[punto_1.1s_ease-in-out_infinite] rounded-full bg-current"
                  style={{ animationDelay: `${i * 160}ms` }}
                />
              ))}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Al cerrar sesión: el espejo de la entrada al panel. Se dibuja en su
 * propia raíz de React, fuera de la página, porque Next guarda oculto el
 * panel al navegar al login y la capa debe seguir encima. Devuelve una
 * función para avisar cuando ya se pidió ir al login.
 */
export function iniciarSalida(logo: string, nombre: string) {
  const raiz = document.documentElement;
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const contenedor = document.createElement("div");
  document.body.append(contenedor);
  // El login aparece sin transición de vista (quedaría encima) y su
  // columna espera para derretirse cuando el chocolate llegue.
  raiz.classList.add("saliendo-panel");
  const soltarCalma = aquietarTransiciones();
  let avisar = () => {};
  const navegado = new Promise<void>((r) => {
    avisar = r;
  });
  const root = createRoot(contenedor);
  const terminar = async () => {
    raiz.classList.remove("saliendo-panel");
    await contenedor.animate({ opacity: [1, 0] }, { duration: 250 }).finished;
    root.unmount();
    contenedor.remove();
    soltarCalma();
  };
  root.render(
    <CapaSalida
      logo={logo}
      nombre={nombre}
      navegado={navegado}
      alTerminar={terminar}
    />,
  );
  return avisar;
}
