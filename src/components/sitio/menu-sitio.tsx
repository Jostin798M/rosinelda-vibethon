"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Goteo } from "./goteo";

const SECCIONES = [
  { href: "/", titulo: "Inicio" },
  { href: "/carta", titulo: "Carta" },
  { href: "/#nosotros", titulo: "Nosotros" },
  { href: "/#promociones", titulo: "Promociones" },
  { href: "/#visitanos", titulo: "Visítanos" },
];

/**
 * Menú del sitio en el teléfono. El botón son tres rayas de mayor a menor
 * (un cono de helado, que igual se lee como menú). Abre una persiana
 * fucsia que baja desde la cabecera y gotea por abajo; las secciones
 * llegan una tras otra. Es un <dialog>: Esc, tocar afuera o elegir una
 * sección lo cierran.
 */
export function MenuSitio({ whatsapp }: { whatsapp: string | null }) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [cerrando, setCerrando] = useState(false);
  const ruta = usePathname();

  const cerrar = () => {
    const d = dialogo.current;
    if (!d?.open) return;
    // La página de atrás vuelve a poder desplazarse ya: así un enlace a
    // una sección (#nosotros) baja hasta ella mientras la persiana sube.
    document.documentElement.classList.remove("menu-abierto");
    setAbierto(false);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) d.close();
    else setCerrando(true);
  };

  // Red de seguridad por si la animación de salida no termina.
  useEffect(() => {
    if (!cerrando) return;
    const t = setTimeout(() => {
      setCerrando(false);
      dialogo.current?.close();
    }, 500);
    return () => clearTimeout(t);
  }, [cerrando]);

  // Al cambiar de página, se guarda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: debe correr cada vez que cambia la ruta.
  useEffect(() => {
    cerrar();
  }, [ruta]);

  useEffect(() => {
    const d = dialogo.current;
    return () => {
      d?.close();
      document.documentElement.classList.remove("menu-abierto");
    };
  }, []);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={abierto}
        onClick={() => {
          if (abierto) return cerrar();
          dialogo.current?.showModal();
          document.documentElement.classList.add("menu-abierto");
          setAbierto(true);
        }}
        className="flex h-10 items-center gap-2 rounded-full bg-white/15 pr-3.5 pl-3 text-sm font-semibold text-leche active:scale-95 sm:hidden"
      >
        <span
          aria-hidden="true"
          className="icono-cono"
          data-abierto={abierto || undefined}
        >
          <span />
          <span />
          <span />
        </span>
        Menú
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: el teclado ya lo cierra con Esc (onCancel); el clic es solo para tocar el fondo. */}
      <dialog
        ref={dialogo}
        aria-label="Secciones del sitio"
        onClose={() => {
          document.documentElement.classList.remove("menu-abierto");
          setAbierto(false);
        }}
        onCancel={(e) => {
          e.preventDefault();
          cerrar();
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) cerrar();
        }}
        onAnimationEnd={(e) => {
          if (cerrando && e.target === e.currentTarget) {
            setCerrando(false);
            dialogo.current?.close();
          }
        }}
        data-cerrando={cerrando || undefined}
        className="persiana m-0 w-full max-w-none bg-transparent p-0 text-leche"
      >
        <div className="bg-fucsia-fondo px-5 pt-28 pb-4">
          <div className="flex h-10 items-center justify-between">
            <p className="font-titulo text-2xl">Rosinelda</p>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar menú"
              className="flex h-10 items-center gap-2 rounded-full bg-white/15 pr-3.5 pl-3 text-sm font-semibold active:scale-95"
            >
              <span aria-hidden="true" className="icono-cono" data-abierto>
                <span />
                <span />
                <span />
              </span>
              Cerrar
            </button>
          </div>
          <nav aria-label="Menú del sitio" className="mt-6">
            <ul>
              {SECCIONES.map(({ href, titulo }, i) => (
                <li
                  key={href}
                  className="persiana-item border-b border-white/15 last:border-0"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <Link
                    href={href}
                    onClick={cerrar}
                    aria-current={
                      href === ruta && ruta !== "/" ? "page" : undefined
                    }
                    className="group flex items-baseline gap-4 py-3 font-titulo text-[2rem] leading-tight font-black [font-variation-settings:'SOFT'_100]"
                  >
                    <span className="w-6 font-sans text-xs font-semibold text-leche/60 tabular-nums">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    <span className="flex-1 transition-[translate] duration-200 group-active:translate-x-1 group-aria-[current=page]:text-amarillo">
                      {titulo}
                    </span>
                    <svg
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                      className="size-5 self-center opacity-60"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M5 12h14m-6-6 6 6-6 6" />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          {whatsapp && (
            <a
              href={whatsapp}
              target="_blank"
              rel="noopener"
              className="persiana-item boton-whatsapp mt-5 w-full justify-center"
              style={{ "--i": SECCIONES.length } as React.CSSProperties}
            >
              Escríbenos por WhatsApp
            </a>
          )}
        </div>
        <Goteo
          variante={7}
          color="var(--color-fucsia-fondo)"
          hacia="transparent"
          corto
          className="-mt-px"
        />
      </dialog>
    </>
  );
}
