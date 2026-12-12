"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { useAnterior } from "./anterior";

export type Pestana = {
  href: string;
  titulo: string;
  /** Si es true, también queda activa en las rutas de abajo (/mesas/3). */
  incluyeSubrutas?: boolean;
};

/**
 * Pestañas de una sección (Inventario, Caja). La pastilla de la activa se
 * desliza a la nueva y la página entra desde el lado que corresponde.
 */
export function Pestanas({
  pestanas,
  etiqueta,
  nombre,
}: {
  pestanas: Pestana[];
  etiqueta: string;
  /** Nombre único de la transición de la pastilla. */
  nombre: string;
}) {
  const ruta = usePathname();
  const actual = pestanas.findIndex(
    (p) =>
      ruta === p.href || (p.incluyeSubrutas && ruta.startsWith(`${p.href}/`)),
  );
  const anterior = useAnterior(actual);
  return (
    <nav
      aria-label={etiqueta}
      className="inline-flex rounded-full bg-crema-300/60 p-1"
    >
      {pestanas.map((p, i) => {
        const activa = i === actual;
        return (
          <Link
            key={p.href}
            href={p.href}
            transitionTypes={i < actual ? VOLVER : AVANZAR}
            aria-current={activa ? "page" : undefined}
            className="relative isolate rounded-full px-5 py-2.5 text-sm font-semibold text-chocolate-600 transition-colors hover:text-chocolate aria-[current=page]:text-crema"
          >
            {activa && (
              <ViewTransition name={nombre} share="transformar" default="none">
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 rounded-full bg-chocolate"
                />
              </ViewTransition>
            )}
            {/* Capa propia: si no, la pastilla que se desliza la tapa. */}
            <span
              style={{
                viewTransitionName: `${nombre}-texto-${i}`,
                viewTransitionClass: activa
                  ? "texto-pestana-activa"
                  : i === anterior
                    ? "texto-pestana-sale"
                    : "texto-pestana",
              }}
            >
              {p.titulo}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
