"use client";

import type { ReactNode } from "react";

/**
 * Enlace para salir del 404. Desde la página de error Next recarga la
 * página entera, así que la transición la hace el navegador (ver
 * @view-transition en globals.css). Este enlace avisa que no se muestre
 * el telón de carga al llegar, para que no tape la animación.
 */
export function EnlaceSalida({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className={className}
      onClick={() => {
        try {
          sessionStorage.setItem("sin-telon", "1");
        } catch {}
      }}
    >
      {children}
    </a>
  );
}
