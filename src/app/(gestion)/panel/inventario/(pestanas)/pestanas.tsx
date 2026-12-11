"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ViewTransition } from "react";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";

const PESTANAS = [
  { href: "/panel/inventario", titulo: "Productos" },
  { href: "/panel/inventario/materia-prima", titulo: "Materia prima" },
];

/** Pestañas del inventario. La pastilla de la activa se desliza a la nueva. */
export function Pestanas() {
  const ruta = usePathname();
  const actual = PESTANAS.findIndex((p) => p.href === ruta);
  return (
    <nav
      aria-label="Vistas del inventario"
      className="inline-flex rounded-full bg-crema-300/60 p-1"
    >
      {PESTANAS.map((p, i) => {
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
              <ViewTransition
                name="inventario-pestana"
                share="transformar"
                default="none"
              >
                <span
                  aria-hidden
                  className="absolute inset-0 -z-10 rounded-full bg-chocolate"
                />
              </ViewTransition>
            )}
            {p.titulo}
          </Link>
        );
      })}
    </nav>
  );
}
