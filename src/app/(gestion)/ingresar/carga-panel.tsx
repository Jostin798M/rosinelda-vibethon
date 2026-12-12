"use client";

import Image from "next/image";
import { type Ref, useLayoutEffect, useRef } from "react";
import { aquietarTransiciones } from "@/components/movimiento/quieta";
import { AnilloTexto } from "./anillo";
import { saludoDeLaHora } from "./bienvenida";

const CURVA = "cubic-bezier(0.65, 0, 0.35, 1)";

const quieto = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const escritorio = () => matchMedia("(min-width: 1024px)").matches;

/** Transformaciones para llevar `el` hasta el rectángulo `otro` (o traerlo de ahí). */
function viaje(el: HTMLElement, otro: DOMRect, haciaOtro: boolean) {
  const a = el.getBoundingClientRect();
  const dx = otro.left + otro.width / 2 - (a.left + a.width / 2);
  const dy = otro.top + otro.height / 2 - (a.top + a.height / 2);
  const lejos = `translate(${dx}px, ${dy}px) scale(${otro.width / a.width})`;
  return haciaOtro ? ["none", lejos] : [lejos, "none"];
}

/** Cuánto se recoge el chocolate para medir lo que la columna o la barra. */
function recorrido(columna: DOMRect) {
  return escritorio()
    ? `translateX(${columna.width - window.innerWidth}px)`
    : `translateY(${columna.height - window.innerHeight}px)`;
}

/**
 * Pantalla al tocar «Entrar» con la contraseña correcta. Al revés del
 * barrido de la carga inicial: el chorreado de arriba se recoge, la
 * columna de chocolate se extiende hasta cubrir todo y el logo con su
 * anillo viaja al centro; aparecen el saludo y la fecha. Se queda hasta
 * que el panel está listo (ver `salirAlPanel`).
 */
export function CargaPanel({
  logo,
  nombre,
  ref,
}: {
  logo: string;
  nombre: string;
  ref?: Ref<HTMLDivElement>;
}) {
  const cortina = useRef<HTMLDivElement>(null);
  const logoCarga = useRef<HTMLDivElement>(null);
  const ahora = new Date();
  const fecha = ahora.toLocaleDateString("es-EC", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  // Mientras la capa está encima no se ve ninguna barra de desplazamiento:
  // si no, al final asomaba la de la página que se deja (un corte).
  useLayoutEffect(() => {
    const raiz = document.documentElement;
    raiz.classList.add("sesion-cambiando");
    return () => raiz.classList.remove("sesion-cambiando");
  }, []);

  useLayoutEffect(() => {
    const hacia = document.getElementById("logo-ingreso");
    const columna = hacia?.closest("aside");
    const telon = cortina.current;
    const marca = logoCarga.current;
    if (!hacia || !columna || !telon || !marca || quieto()) return;

    // 1. El chorreado sube (lo contrario a derretirse). La capa ya tapa
    //    la columna desde el primer instante, así que se recoge una copia
    //    encima de ella, en el mismo lugar.
    const chorreado = columna.querySelector<SVGElement>("svg.tras-carga");
    let gotas: SVGElement | null = null;
    if (chorreado) {
      const r = chorreado.getBoundingClientRect();
      gotas = chorreado.cloneNode(true) as SVGElement;
      gotas.removeAttribute("class");
      gotas.setAttribute("class", "pointer-events-none text-white/[0.06]");
      Object.assign(gotas.style, {
        position: "fixed",
        left: `${r.left}px`,
        top: `${r.top}px`,
        width: `${r.width}px`,
        height: `${r.height}px`,
        transformOrigin: "top",
      });
      telon.after(gotas);
      const recoger = gotas.animate([{ scale: "1 1" }, { scale: "1 0" }], {
        duration: 650,
        easing: "cubic-bezier(0.5, 0, 0.75, 0)",
        fill: "forwards",
      });
      // Ya recogido, sobra (y no debe pasar a la copia de salirAlPanel).
      recoger.finished.then(
        () => gotas?.remove(),
        () => {},
      );
    }

    // 2. La columna se extiende hasta cubrir la pantalla y el logo viaja
    //    de su lugar en el login al centro, con el anillo en el mismo
    //    ángulo para que las letras no salten.
    const giroCarga = marca.querySelector("svg")?.getAnimations()[0];
    const giroLogin = hacia.parentElement
      ?.querySelector("svg")
      ?.getAnimations()[0];
    if (giroCarga && giroLogin) giroCarga.currentTime = giroLogin.currentTime;
    const opciones: KeyframeAnimationOptions = {
      duration: 900,
      delay: 450,
      easing: CURVA,
      fill: "backwards",
    };
    const animaciones = [
      telon.animate(
        { transform: [recorrido(columna.getBoundingClientRect()), "none"] },
        opciones,
      ),
      marca.animate(
        { transform: viaje(marca, hacia.getBoundingClientRect(), false) },
        opciones,
      ),
    ];
    // Si el efecto se repite, se mide de nuevo sin el movimiento anterior.
    return () => {
      for (const a of animaciones) a.cancel();
      gotas?.remove();
    };
  }, []);

  return (
    // biome-ignore lint/a11y/useSemanticElements: es una capa a pantalla completa con bloques adentro; <output> es para contenido en línea.
    <div
      ref={ref}
      role="status"
      aria-live="polite"
      className="carga-panel fixed inset-0 z-[60] overflow-hidden"
    >
      <div
        ref={cortina}
        data-cortina=""
        className="ingreso-cacao absolute inset-0 bg-cacao will-change-transform"
      />
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-6 text-leche">
        <div
          ref={logoCarga}
          data-logo=""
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
          data-textos=""
          className="animate-[aparecer_500ms_var(--ease-suave)_1150ms_both] text-center"
        >
          <p className="mt-14 font-titulo text-4xl sm:text-5xl">
            {saludoDeLaHora(ahora.getHours())},{" "}
            <em className="text-fucsia">{nombre}</em>
          </p>
          <p className="mt-2 text-leche/60 first-letter:uppercase">{fecha}</p>
          <p className="mt-10 flex items-center justify-center gap-2 text-sm text-leche/50">
            Abriendo tu panel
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

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Espera a que el panel esté en pantalla con todo su contenido (máx.
 * 10 s): su logo cargado y sin ningún esqueleto (`data-cargando-pagina`),
 * ni el de la página ni el del menú de la barra, que llegan por separado.
 */
async function panelListo() {
  const limite = performance.now() + 10_000;
  while (performance.now() < limite) {
    const logo = document.getElementById(
      "logo-panel",
    ) as HTMLImageElement | null;
    if (
      logo &&
      logo.getBoundingClientRect().width > 0 &&
      logo.complete &&
      // Solo los que se ven: Next puede guardar ocultas otras pantallas.
      ![...document.querySelectorAll("[data-cargando-pagina]")].some(
        (e) => e.getClientRects().length > 0,
      )
    )
      return logo;
    await espera(50);
  }
  return null;
}

/**
 * Justo antes de navegar al panel. La pantalla del login queda guardada
 * (oculta) al cambiar de página, así que la capa de chocolate se copia
 * fuera de React para que siga encima. Cuando el panel está listo, el
 * chocolate se barre hasta la barra del panel (a la izquierda en
 * computador, sin las ondas porque esa barra es recta; arriba en el
 * celular), el logo viaja al logo pequeño de la barra y la capa se funde
 * con ella.
 */
export function salirAlPanel(capa: HTMLElement | null) {
  if (!capa || quieto()) return;
  const raiz = document.documentElement;
  const copia = capa.cloneNode(true) as HTMLElement;
  copia.removeAttribute("role");
  copia.removeAttribute("aria-live");
  copia.setAttribute("aria-hidden", "true");
  copia.style.pointerEvents = "none";
  // Lo que ya entró no se vuelve a animar en la copia.
  for (const el of copia.querySelectorAll<HTMLElement>("[data-textos]"))
    el.style.animation = "none";
  // Con nombre propio, la capa también queda encima durante la transición
  // de vista del cambio de página (si no, el panel se asoma un instante).
  copia.style.viewTransitionName = "capa-sesion";
  document.body.append(copia);
  const giro = capa.querySelector("svg")?.getAnimations()[0];
  const giroCopia = copia.querySelector("svg")?.getAnimations()[0];
  if (giro && giroCopia) giroCopia.currentTime = giro.currentTime;

  // Mientras tanto el panel entra sin su transición (quedaría encima del
  // chocolate) y sus bloques esperan para aparecer cuando se descubra.
  raiz.classList.add("entrando-panel");
  const soltarCalma = aquietarTransiciones();

  const terminar = () => {
    copia.remove();
    soltarCalma();
    raiz.classList.remove("entrando-panel");
  };

  panelListo().then(async (logoPanel) => {
    const telon = copia.querySelector<HTMLElement>("[data-cortina]");
    const marca = copia.querySelector<HTMLElement>("[data-logo]");
    const barra = logoPanel?.closest("aside");
    if (!logoPanel || !barra || !telon || !marca) {
      await copia.animate({ opacity: [1, 0] }, { duration: 300 }).finished;
      terminar();
      return;
    }
    // Un momento para que el panel termine de acomodarse.
    await espera(60);
    raiz.classList.remove("entrando-panel");
    const opciones: KeyframeAnimationOptions = {
      duration: 900,
      delay: 150,
      easing: CURVA,
      fill: "forwards",
    };
    copia
      .querySelector("[data-textos]")
      ?.animate(
        { opacity: [1, 0], translate: ["0 0", "0 10px"] },
        { duration: 250, fill: "forwards" },
      );
    marca
      .querySelector("svg")
      ?.animate({ opacity: [1, 0] }, { duration: 450, fill: "forwards" });
    telon.classList.add("sin-ola");
    telon.animate(
      {
        transform: ["none", recorrido(barra.getBoundingClientRect())],
        backgroundColor: [
          getComputedStyle(telon).backgroundColor,
          getComputedStyle(barra).backgroundColor,
        ],
      },
      opciones,
    );
    await marca.animate(
      { transform: viaje(marca, logoPanel.getBoundingClientRect(), true) },
      opciones,
    ).finished;
    // El chocolate ya es la barra: se funde y aparecen sus enlaces.
    await copia.animate({ opacity: [1, 0] }, { duration: 280 }).finished;
    terminar();
  });
}
