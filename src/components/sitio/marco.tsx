import Image from "next/image";
import Link from "next/link";
import { type ReactNode, ViewTransition } from "react";
import { VOLVER } from "@/components/movimiento/tipos";
import { BotonTema } from "@/components/tema/boton-tema";
import type { DatosDelSitio } from "@/datos/sitio";
import { urlMedio } from "@/lib/medios";
import { Goteo } from "./goteo";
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
              <Link
                href="/carta"
                className="underline-offset-[6px] decoration-2 hover:underline"
              >
                Carta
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
                  className="boton-crema h-10! px-4!"
                  target="_blank"
                  rel="noopener"
                >
                  WhatsApp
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
      <VolverArriba />
    </div>
  );
}

function Pie({ local }: { local: Local }) {
  const telefono = enlaceTelefono(local);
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
          <p className="font-titulo text-5xl">Rosinelda</p>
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
          {local.facebookUrl && (
            <p>
              <a
                href={local.facebookUrl}
                target="_blank"
                rel="noopener"
                className="underline-offset-4 hover:underline"
              >
                Facebook
              </a>
            </p>
          )}
        </div>
      </div>
      <div className="border-t border-leche/10">
        <p className="mx-auto max-w-6xl px-5 pt-5 pb-2 text-sm text-leche/60">
          © {new Date().getFullYear()} Rosinelda · Ibarra, Ecuador
        </p>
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
      c: "top-[8%] left-[2%] w-28 [--vel:1.6] [--giro:-25deg] [--prof:2.2] [--ritmo:5s] max-sm:top-[3%] max-sm:right-2 max-sm:left-auto max-sm:w-16",
    },
    {
      f: "kiwi",
      c: "top-[62%] -left-8 w-28 [--vel:.9] [--giro:30deg] [--prof:1.4] [--ritmo:7s] max-sm:hidden",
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
  ];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {frutas.map(({ f, c }) => (
        <span key={f} className={`flota absolute ${c}`}>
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
