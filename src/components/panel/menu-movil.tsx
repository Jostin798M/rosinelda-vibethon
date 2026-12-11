"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { BotonSalir } from "./boton-salir";
import { IconoSeccion, type NombreIcono } from "./iconos";

type Enlace = { href: string; titulo: string; icono: NombreIcono };

function estaActiva(href: string, ruta: string) {
  return href === "/panel" ? ruta === href : ruta.startsWith(href);
}

/**
 * Menú lateral del celular. Un cajón chocolate entra desde la izquierda
 * con su borde derecho ondulado (chocolate que chorrea), las secciones
 * aparecen una tras otra y el fondo se oscurece. Es un <dialog>: el foco
 * queda adentro y se cierra con Esc, tocando afuera o al elegir sección.
 */
export function MenuMovil({
  enlaces,
  nombre,
  rol,
  iniciales,
}: {
  enlaces: Enlace[];
  nombre: string;
  rol: string;
  iniciales: string;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [cerrando, setCerrando] = useState(false);
  const ruta = usePathname();
  const actual = enlaces.findIndex(({ href }) => estaActiva(href, ruta));

  const cerrar = () => {
    const d = dialogo.current;
    if (!d?.open) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      d.close();
      return;
    }
    // Primero la animación de salida, luego se cierra de verdad.
    setCerrando(true);
  };

  // Al cambiar de página, el menú se guarda.
  // biome-ignore lint/correctness/useExhaustiveDependencies: debe correr cada vez que cambia la ruta.
  useEffect(() => {
    cerrar();
  }, [ruta]);

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        aria-haspopup="dialog"
        className="flex h-10 items-center gap-2.5 rounded-full bg-white/10 pr-4 pl-3 text-sm font-semibold text-leche active:scale-95"
      >
        <span aria-hidden className="flex w-4 flex-col gap-[3px]">
          <span className="h-0.5 rounded-full bg-current" />
          <span className="h-0.5 w-3 rounded-full bg-current" />
          <span className="h-0.5 rounded-full bg-current" />
        </span>
        Menú
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: el teclado ya lo cierra con Esc (onCancel); el clic es solo para tocar el fondo. */}
      <dialog
        ref={dialogo}
        aria-label="Menú"
        onCancel={(e) => {
          e.preventDefault();
          cerrar();
        }}
        onClick={(e) => {
          // Tocar el fondo oscuro (fuera del cajón) lo cierra.
          if (e.target === e.currentTarget) cerrar();
        }}
        onAnimationEnd={(e) => {
          if (cerrando && e.target === e.currentTarget) {
            setCerrando(false);
            dialogo.current?.close();
          }
        }}
        data-cerrando={cerrando || undefined}
        className="cajon m-0 h-dvh max-h-dvh w-[min(20rem,86vw)] max-w-none bg-transparent p-0 text-leche"
      >
        <div className="cajon-papel flex h-full flex-col gap-8 bg-cacao py-6 pr-10 pl-6">
          <div className="flex items-center justify-between">
            <p className="font-titulo text-2xl">Rosinelda</p>
            <button
              type="button"
              onClick={cerrar}
              aria-label="Cerrar menú"
              className="grid size-10 place-items-center rounded-full bg-white/10 text-xl active:scale-90"
            >
              ×
            </button>
          </div>
          <nav aria-label="Secciones del panel">
            <ul className="space-y-1">
              {enlaces.map(({ href, titulo, icono }, i) => (
                <li
                  key={href}
                  className="cajon-item"
                  style={{ "--i": i } as React.CSSProperties}
                >
                  <Link
                    href={href}
                    transitionTypes={i < actual ? VOLVER : AVANZAR}
                    aria-current={i === actual ? "page" : undefined}
                    className="flex items-center gap-4 rounded-2xl px-4 py-3.5 font-titulo text-2xl text-leche/75 aria-[current=page]:bg-leche aria-[current=page]:text-cacao"
                  >
                    <IconoSeccion nombre={icono} className="size-6" />
                    <span className="flex-1">{titulo}</span>
                    <span aria-hidden className="text-base opacity-50">
                      →
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div
            className="cajon-item mt-auto space-y-5 border-t border-white/10 pt-5"
            style={{ "--i": enlaces.length } as React.CSSProperties}
          >
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="grid size-11 shrink-0 place-items-center rounded-full bg-fucsia font-semibold text-white shadow-[inset_0_-2px_0_rgb(0_0_0/0.2)]"
              >
                {iniciales}
              </span>
              <div className="min-w-0">
                <p className="truncate font-semibold">{nombre}</p>
                <p className="text-sm text-leche/60">{rol}</p>
              </div>
            </div>
            <BotonSalir />
          </div>
        </div>
      </dialog>
    </>
  );
}
