import Image from "next/image";
import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { EnlaceSalida } from "@/components/sitio/enlace-salida";
import { Goteo } from "@/components/sitio/goteo";
import { Frutas } from "@/components/sitio/marco";
import { SigueRaton } from "@/components/sitio/sigue-raton";
import { urlMedio } from "@/lib/medios";

export const metadata = { title: "Se derritió · Rosinelda" };

/**
 * Cono que se cayó: la bola se derrite en un charco que gotea, el cono
 * se menea en el piso. Es el «0» del 404.
 */
function ConoCaido() {
  return (
    <svg
      aria-hidden="true"
      viewBox="14 80 202 120"
      className="cono-caido h-[0.7em] w-auto overflow-visible"
    >
      {/* Charco */}
      <path
        className="charco"
        d="M18 172c0-14 30-20 92-20s92 6 92 20c0 8-12 12-26 12-4 0-6 10-14 10s-8-10-16-10H86c-6 0-6 14-15 14s-9-14-17-14c-20 0-36-4-36-12Z"
        fill="#fbd0dc"
      />
      {/* Bola derritiéndose */}
      <g className="bola">
        <path
          d="M64 150c-6-34 14-62 46-62s52 28 46 62c-4 4-10 0-12 6-3 10-6 22-12 22s-6-14-8-22c-2-6-8-6-10 0-3 9-4 30-11 30s-7-22-9-30c-2-6-10-4-14 0-3 3-12 0-16-6Z"
          fill="#f3a2ba"
          stroke="#3d1c0c"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <ellipse cx="92" cy="110" rx="12" ry="7" fill="#fff" opacity="0.6" />
        <circle
          cx="128"
          cy="96"
          r="7"
          fill="#e81f76"
          stroke="#3d1c0c"
          strokeWidth="4"
        />
      </g>
      {/* Cono en el piso */}
      <g className="cono">
        <path
          d="M150 128 212 160 158 176Z"
          fill="#f2b65a"
          stroke="#3d1c0c"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M165 136 162 172M180 144 172 172M196 152 188 168M156 150 205 159M158 164 196 164"
          stroke="#3d1c0c"
          strokeWidth="3"
          strokeLinecap="round"
          opacity="0.55"
        />
      </g>
    </svg>
  );
}

export default function NoEncontrada() {
  return (
    <Escena>
      <main
        data-pagina-404
        className="sitio-publico flex min-h-dvh flex-1 flex-col overflow-x-clip bg-crema"
      >
        <SigueRaton className="relative isolate bg-fucsia-fondo text-leche">
          <Frutas />
          <div className="relative mx-auto flex max-w-4xl flex-col items-center px-5 pt-8 pb-4 text-center">
            <Link
              href="/"
              transitionTypes={VOLVER}
              className="group flex items-center gap-2.5 self-start"
            >
              <Image
                src={urlMedio("sitio/logo-insignia.png")}
                alt=""
                width={44}
                height={44}
                className="rounded-full ring-2 ring-leche/80 transition-[rotate] duration-500 group-hover:rotate-[-12deg]"
              />
              <span className="font-titulo text-2xl">Rosinelda</span>
            </Link>

            <p className="mt-10 flex items-end justify-center gap-[0.04em] font-titulo text-[clamp(7rem,26vw,15rem)] leading-[0.8] font-black [font-variation-settings:'SOFT'_100,'WONK'_1]">
              <span className="sr-only">Error 404</span>
              <span aria-hidden="true" className="palabra [--i:1]">
                4
              </span>
              <span aria-hidden="true" className="palabra [--i:2]">
                <ConoCaido />
              </span>
              <span aria-hidden="true" className="palabra [--i:3]">
                4
              </span>
            </p>
            <h1 className="palabra mt-8 text-[clamp(2.2rem,6vw,3.8rem)] leading-none font-black [--i:4] [font-variation-settings:'SOFT'_100]">
              ¡Ups! Este helado <em className="text-amarillo">se derritió</em>
            </h1>
            <p className="palabra mt-5 max-w-md text-xl text-leche/90 [--i:5]">
              La página que buscas no existe o se mudó de vitrina. Mientras la
              limpiamos, tenemos copas recién servidas.
            </p>
            <div className="palabra mt-8 flex flex-wrap justify-center gap-3 [--i:6]">
              <EnlaceSalida href="/" className="boton-crema">
                Volver al inicio
              </EnlaceSalida>
              <EnlaceSalida href="/carta" className="boton-borde-crema">
                Ver la carta
              </EnlaceSalida>
            </div>
          </div>
        </SigueRaton>
        <Goteo
          variante={13}
          color="var(--color-fucsia-fondo)"
          className="-mt-px"
        />
      </main>
    </Escena>
  );
}
