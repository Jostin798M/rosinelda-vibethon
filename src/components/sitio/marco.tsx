import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import type { DatosDelSitio } from "@/datos/sitio";
import { urlMedio } from "@/lib/medios";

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
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-papel focus:px-4 focus:py-2"
      >
        Saltar al contenido
      </a>
      <header className="sticky top-0 z-30 border-b border-chocolate/10 bg-crema/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="Rosinelda, inicio"
          >
            <Image
              src={urlMedio("sitio/logo-insignia.png")}
              alt=""
              width={40}
              height={40}
            />
            <span className="font-titulo text-xl">Rosinelda</span>
          </Link>
          <nav
            aria-label="Secciones"
            className="ml-auto flex items-center gap-5 text-[0.95rem] font-semibold"
          >
            <Link href="/carta" className="hover:text-fucsia-700">
              Carta
            </Link>
            <Link
              href="/#promociones"
              className="hover:text-fucsia-700 max-sm:hidden"
            >
              Promociones
            </Link>
            <Link
              href="/#visitanos"
              className="hover:text-fucsia-700 max-sm:hidden"
            >
              Visítanos
            </Link>
            {whatsapp && (
              <a
                href={whatsapp}
                className="boton-principal h-10! px-4!"
                target="_blank"
                rel="noopener"
              >
                WhatsApp
              </a>
            )}
          </nav>
        </div>
      </header>
      <main id="contenido" className="flex-1">
        {children}
      </main>
      <Pie local={local} />
    </div>
  );
}

function Pie({ local }: { local: Local }) {
  const telefono = enlaceTelefono(local);
  return (
    <footer className="mt-24 bg-cacao text-leche">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-14 sm:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <p className="font-titulo text-3xl">Rosinelda</p>
          <p className="mt-2 max-w-xs text-leche/75">
            Heladería, frutería y cafetería en Ibarra desde 1988.{" "}
            {local.eslogan ?? "El placer de saborear."}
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
        <p className="mx-auto max-w-6xl px-5 py-5 text-sm text-leche/60">
          © {new Date().getFullYear()} Rosinelda · Ibarra, Ecuador
        </p>
      </div>
    </footer>
  );
}

/** Frutas recortadas del manual de marca que se mueven a distinto ritmo al bajar. */
export function Frutas() {
  const frutas = [
    {
      f: "fresa",
      c: "[--prof:2.2] top-[6%] -left-6 w-28 [--vel:1.6] [--giro:-25deg] max-sm:top-2 max-sm:right-3 max-sm:left-auto max-sm:w-16",
    },
    {
      f: "kiwi",
      c: "[--prof:1.4] top-[58%] -left-10 w-24 [--vel:.9] [--giro:30deg] max-sm:hidden",
    },
    {
      f: "cereza",
      c: "[--prof:3] -top-4 right-[38%] w-16 [--vel:2.2] [--giro:40deg] max-lg:hidden",
    },
    {
      f: "frambuesa",
      c: "[--prof:2.6] bottom-[8%] right-[44%] w-14 [--vel:1.3] [--giro:-35deg] max-lg:hidden",
    },
    {
      f: "naranja-desenfocada",
      c: "[--prof:-1.2] -bottom-10 -right-8 w-40 [--vel:.6] [--giro:15deg] opacity-80",
    },
  ];
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {frutas.map(({ f, c }) => (
        <Image
          key={f}
          src={urlMedio(`sitio/${f}.webp`)}
          alt=""
          width={200}
          height={200}
          className={`fruta profundo absolute h-auto ${c}`}
        />
      ))}
    </div>
  );
}
