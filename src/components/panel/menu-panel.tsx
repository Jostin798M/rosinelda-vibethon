"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";

type Enlace = { href: string; titulo: string };

function estaActiva(href: string, ruta: string) {
  return href === "/panel" ? ruta === href : ruta.startsWith(href);
}

/**
 * Menú del panel: lista vertical en computador, fila desplazable en el
 * celular. La pastilla oscura de la sección actual se desliza hasta la
 * nueva, y la página entra desde abajo del menú hacia adelante o hacia
 * atrás según el orden de las secciones.
 */
export function MenuPanel({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  const actual = enlaces.findIndex(({ href }) => estaActiva(href, ruta));
  return (
    <nav aria-label="Secciones del panel">
      <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:px-0">
        {enlaces.map(({ href, titulo }, i) => {
          const activa = i === actual;
          return (
            <li key={href} className="entrada shrink-0" style={paso(i + 1)}>
              <Link
                href={href}
                transitionTypes={i < actual ? VOLVER : AVANZAR}
                aria-current={activa ? "page" : undefined}
                className="relative isolate block rounded-full px-4 py-2 text-sm font-semibold text-chocolate-600 transition-colors hover:bg-crema-300/60 hover:text-chocolate aria-[current=page]:text-crema aria-[current=page]:hover:bg-transparent aria-[current=page]:hover:text-crema lg:rounded-xl"
              >
                {activa && (
                  <ViewTransition
                    name="menu-seccion-activa"
                    share="transformar"
                    default="none"
                  >
                    <span
                      aria-hidden
                      className="absolute inset-0 -z-10 rounded-full bg-chocolate lg:rounded-xl"
                    />
                  </ViewTransition>
                )}
                {titulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
