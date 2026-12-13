"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * «Inicio» del menú. Si ya estás en la portada, el enlace no cambiaría
 * nada: entonces sube hasta arriba con suavidad (y limpia el #sección).
 */
export function EnlaceInicio({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  const ruta = usePathname();
  return (
    <Link
      href="/"
      className={className}
      onClick={(e) => {
        if (ruta !== "/") return;
        e.preventDefault();
        if (location.hash) history.replaceState(null, "", "/");
        scrollTo({ top: 0, behavior: "smooth" });
      }}
    >
      {children}
    </Link>
  );
}
