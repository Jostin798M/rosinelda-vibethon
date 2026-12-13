import Image from "next/image";
import Link from "next/link";
import { type ReactNode, ViewTransition } from "react";
import { VOLVER } from "@/components/movimiento/tipos";
import { BotonTema } from "@/components/tema/boton-tema";
import type { DatosDelSitio } from "@/datos/sitio";
import type { Red } from "@/db/esquema";
import { urlMedio } from "@/lib/medios";
import { EnlaceInicio } from "./enlace-inicio";
import { Goteo } from "./goteo";
import { IconoRed, NOMBRE_RED } from "./iconos-redes";
import { MiPedido } from "./pedido-whatsapp";
import { VolverArriba } from "./volver-arriba";

type Local = DatosDelSitio["local"];

export function enlaceWhatsapp(local: Local, texto = "Hola, Rosinelda") {
  const numero = (local.whatsapp ?? "").replace(/\D/g, "");
  return numero
    ? `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`
    : null;
}

export function enlaceTelefono(local: Local) {
  const numero = (local.telefono ?? "").replace(/\D/g, "");
  return numero ? `tel:+593${numero.replace(/^0/, "")}` : null;
}

/** Ícono de WhatsApp (globo con teléfono), en el color del texto. */
export function IconoWhatsapp({
  className = "size-5",
}: {
  className?: string;
}) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className={className}>
      <path
        d="M12 2.2a9.8 9.8 0 0 0-8.4 14.8L2.3 21.7l4.8-1.3A9.8 9.8 0 1 0 12 2.2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        fill="currentColor"
        d="M8.6 7.3c.3-.6.6-.6.9-.6h.6c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .6l-.5.7c-.1.2-.1.4 0 .6.6 1.1 1.5 2 2.6 2.6.2.1.4.1.6 0l.7-.6c.2-.1.4-.2.6-.1l1.9.9c.3.1.4.3.4.5 0 .6-.2 1.3-.7 1.7-.6.5-1.5.6-2.3.4-1.6-.4-3.1-1.3-4.3-2.5S8.4 11.4 8 9.8c-.2-.9 0-1.8.6-2.5Z"
      />
    </svg>
  );
}

/** Cabecera y pie del sitio público, alrededor de cada página. */
export function Marco({
  local,
  children,
}: {
  local: Local;
  children: ReactNode;
}) {
  const whatsapp = enlaceWhatsapp(local);
  return (
    <div className="sitio-publico flex min-h-dvh flex-col overflow-x-clip">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-papel focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      {/* Con nombre propio: al cambiar de página se queda quieta mientras
          el contenido se desliza. */}
      <ViewTransition name="cabecera-sitio">
        <header className="sticky top-0 z-40 bg-fucsia-fondo text-leche">
          <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
            <Link
              href="/"
              transitionTypes={VOLVER}
              className="group flex items-center gap-2.5"
              aria-label="Rosinelda, inicio"
            >
              <Image
                src={urlMedio("sitio/logo-insignia.png")}
                alt=""
                width={44}
                height={44}
                className="rounded-full ring-2 ring-leche/80 transition-[rotate] duration-500 group-hover:rotate-[-12deg]"
              />
              <span className="font-titulo text-2xl max-[430px]:sr-only">
                Rosinelda
              </span>
            </Link>
            <nav
              aria-label="Secciones"
              className="ml-auto flex items-center gap-5 font-semibold"
            >
              <EnlaceInicio className="underline-offset-[6px] decoration-2 hover:underline max-lg:hidden">
                Inicio
              </EnlaceInicio>
              <Link
                href="/carta"
                aria-label="Carta"
                className="underline-offset-[6px] decoration-2 hover:underline max-sm:grid max-sm:size-10 max-sm:place-items-center max-sm:rounded-full max-sm:bg-white/15 max-sm:hover:no-underline"
              >
                {/* En el teléfono, un ícono de carta (menú abierto) */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className="size-5 sm:hidden"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5Z" />
                  <path d="M12 6.5v13M6.5 9h2.5M6.5 12h2.5M15 9h2.5M15 12h2.5" />
                </svg>
                <span className="max-sm:hidden">Carta</span>
              </Link>
              <Link
                href="/#nosotros"
                className="underline-offset-[6px] decoration-2 hover:underline max-md:hidden"
              >
                Nosotros
              </Link>
              <Link
                href="/#promociones"
                className="underline-offset-[6px] decoration-2 hover:underline max-sm:hidden"
              >
                Promociones
              </Link>
              <Link
                href="/#visitanos"
                className="underline-offset-[6px] decoration-2 hover:underline max-sm:hidden"
              >
                Visítanos
              </Link>
              <BotonTema className="relative grid bg-white/15 text-leche" />
              {whatsapp && (
                <a
                  href={whatsapp}
                  className="boton-whatsapp"
                  target="_blank"
                  rel="noopener"
                >
                  <IconoWhatsapp />
                  <span className="max-[380px]:sr-only">WhatsApp</span>
                </a>
              )}
            </nav>
          </div>
        </header>
      </ViewTransition>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <Pie local={local} />
      <MiPedido
        whatsapp={local.whatsapp}
        horario={local.horario}
        ciudad={local.ciudad}
      />
      <VolverArriba />
    </div>
  );
}

function Pie({ local }: { local: Local }) {
  const telefono = enlaceTelefono(local);
  const redes = (
    [
      { red: "instagram", url: local.instagramUrl },
      { red: "facebook", url: local.facebookUrl },
      { red: "tiktok", url: local.tiktokUrl },
    ] as const
  ).filter((r): r is { red: Red; url: string } => Boolean(r.url));
  return (
    <footer className="mt-24 bg-cacao text-leche">
      <Goteo
        variante={4}
        color="var(--color-crema)"
        hacia="var(--color-cacao)"
        className="-mt-px"
      />
      <div className="mx-auto grid max-w-6xl gap-10 px-5 pt-6 pb-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-4">
            <Image
              src={urlMedio("sitio/logo-insignia.png")}
              alt=""
              width={72}
              height={72}
              className="size-16 rounded-full ring-2 ring-leche/80 sm:size-[4.5rem]"
            />
            <p className="font-titulo text-5xl">Rosinelda</p>
          </div>
          <p className="mt-3 max-w-xs text-leche/75">
            Heladería, frutería y cafetería en Ibarra desde 1988.
          </p>
          <p className="mt-6 font-titulo text-2xl text-amarillo italic">
            {local.eslogan ?? "El placer de saborear"}
          </p>
        </div>
        <div className="space-y-1.5 text-leche/85">
          <p className="font-semibold text-leche">Dónde</p>
          <p>{local.direccion}</p>
          {local.referencia && <p>{local.referencia}</p>}
          <p>{local.ciudad ?? "Ibarra"}</p>
        </div>
        <div className="space-y-1.5 text-leche/85">
          <p className="font-semibold text-leche">Cuándo y cómo</p>
          {local.horario && <p>{local.horario}</p>}
          {telefono && (
            <p>
              <a href={telefono} className="underline-offset-4 hover:underline">
                {local.telefono}
              </a>
            </p>
          )}
          {redes.length > 0 && (
            <ul className="flex gap-2 pt-2" aria-label="Redes sociales">
              {redes.map((r) => (
                <li key={r.red}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener"
                    aria-label={`Rosinelda en ${NOMBRE_RED[r.red]}`}
                    title={NOMBRE_RED[r.red]}
                    className="grid size-10 place-items-center rounded-full bg-leche/10 text-leche transition-colors hover:bg-amarillo hover:text-cacao"
                  >
                    <IconoRed red={r.red} />
                  </a>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-leche/10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-5 pt-5 pb-2 text-sm text-leche/60">
          <p>© {new Date().getFullYear()} Rosinelda · Ibarra, Ecuador</p>
          <nav aria-label="Legal" className="flex gap-4">
            <Link
              href="/privacidad"
              className="text-leche/85 underline-offset-4 hover:text-amarillo hover:underline"
            >
              Privacidad
            </Link>
            <Link
              href="/terminos"
              className="text-leche/85 underline-offset-4 hover:text-amarillo hover:underline"
            >
              Términos y condiciones
            </Link>
          </nav>
          {/* Para el personal: lleva al ingreso del panel (Google no lo sigue). */}
          <Link
            href="/ingresar"
            rel="nofollow"
            className="rounded-full border border-leche/25 px-3 py-1 text-leche/85 transition-colors hover:border-amarillo hover:text-amarillo"
          >
            Ingreso del personal
          </Link>
        </div>
        <p className="mx-auto max-w-6xl px-5 pb-6 text-sm text-leche/60">
          Hecho por Jostin Mora Cobos | josmocobos | portafolio:{" "}
          <a
            href="https://josmocobos.vercel.app"
            target="_blank"
            rel="noopener"
            className="text-leche/85 underline underline-offset-4 hover:text-amarillo"
          >
            josmocobos.vercel.app
          </a>
        </p>
      </div>
    </footer>
  );
}

/**
 * Frutas recortadas del manual de marca: flotan cada una a su ritmo, suben
 * a distinta velocidad al bajar (parallax) y se corren hacia el mouse.
 */
export function Frutas() {
  const frutas = [
    {
      f: "fresa",
      c: "top-[8%] left-[2%] w-28 [--vel:1.6] [--giro:-25deg] [--prof:2.2] [--ritmo:5s] max-lg:top-[3%] max-lg:right-2 max-lg:left-auto max-lg:w-16",
    },
    {
      f: "kiwi",
      c: "top-[62%] -left-8 w-28 [--vel:.9] [--giro:30deg] [--prof:1.4] [--ritmo:7s] max-lg:hidden",
    },
    {
      f: "cereza",
      c: "top-[4%] right-[42%] w-20 [--vel:2.2] [--giro:40deg] [--prof:3] [--ritmo:4.5s] max-lg:hidden",
    },
    {
      f: "frambuesa",
      c: "bottom-[14%] left-[44%] w-16 [--vel:1.3] [--giro:-35deg] [--prof:2.6] [--ritmo:6s] max-lg:hidden",
    },
    {
      f: "naranja-desenfocada",
      c: "-bottom-6 -right-10 w-48 [--vel:.6] [--giro:15deg] [--prof:-1.2] [--ritmo:8s] opacity-90",
    },
    {
      f: "kiwi",
      id: "kiwi-chico",
      c: "top-[16%] right-[3%] w-14 blur-[1.5px] [--vel:1.9] [--giro:-50deg] [--prof:2.8] [--ritmo:5.5s] max-lg:hidden",
    },
    {
      f: "frambuesa",
      id: "frambuesa-abajo",
      c: "bottom-[6%] left-[18%] w-12 rotate-45 [--vel:1.1] [--giro:60deg] [--prof:1.8] [--ritmo:6.5s] max-lg:bottom-[3%] max-lg:left-[70%]",
    },
  ];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {frutas.map(({ f, c, id }) => (
        <span key={id ?? f} className={`flota absolute ${c}`}>
          <Image
            src={urlMedio(`sitio/${f}.webp`)}
            alt=""
            width={220}
            height={220}
            className="fruta profundo h-auto w-full drop-shadow-[0_18px_18px_rgb(61_28_12/0.3)]"
          />
        </span>
      ))}
    </div>
  );
}
