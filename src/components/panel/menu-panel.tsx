"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { IconoSeccion, type NombreIcono } from "./iconos";

type Enlace = { href: string; titulo: string; icono: NombreIcono };

function estaActiva(href: string, ruta: string) {
  return href === "/panel" ? ruta === href : ruta.startsWith(href);
}

/**
 * Menú lateral del panel (computador; en el celular está el cajón). La
 * pastilla oscura de la sección actual se desliza hasta la
 * nueva, y la página entra desde abajo del menú hacia adelante o hacia
 * atrás según el orden de las secciones.
 */
export function MenuPanel({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  const actual = enlaces.findIndex(({ href }) => estaActiva(href, ruta));
  return (
    <nav aria-label="Secciones del panel">
      <ul className="flex flex-col gap-1">
        {enlaces.map(({ href, titulo, icono }, i) => {
          const activa = i === actual;
          return (
            <li key={href} className="entrada" style={paso(i + 1)}>
              <Link
                href={href}
                transitionTypes={i < actual ? VOLVER : AVANZAR}
                aria-current={activa ? "page" : undefined}
                className="relative isolate flex items-center gap-3 rounded-full px-4 py-2 text-sm font-semibold text-[color-mix(in_srgb,var(--color-leche)_70%,var(--color-cacao))] transition-colors hover:bg-white/8 hover:text-leche aria-[current=page]:text-cacao aria-[current=page]:hover:bg-transparent aria-[current=page]:hover:text-cacao lg:rounded-xl lg:px-4 lg:py-2.5 lg:text-[0.95rem]"
              >
                {activa && (
                  <ViewTransition
                    name="menu-seccion-activa"
                    share="transformar"
                    default="none"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 rounded-full bg-leche shadow-[inset_0_-2px_0_rgb(61_28_12/0.12)] lg:rounded-xl"
                    />
                  </ViewTransition>
                )}
                {/* Capa propia, por encima de la pastilla que se desliza
                    (si no, la tapa mientras se mueve; ver globals.css). */}
                <span
                  className="flex items-center gap-3"
                  style={{
                    viewTransitionName: `menu-enlace-${i}`,
                    viewTransitionClass: activa
                      ? "texto-menu-activo"
                      : "texto-menu",
                  }}
                >
                  <IconoSeccion nombre={icono} />
                  {titulo}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
