"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { IconoAjuste, SECCIONES_AJUSTES } from "./secciones";

/** Submenú de Ajustes (computador): fijo a la izquierda mientras se baja. */
export function MenuAjustes() {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones de ajustes" className="sticky top-6">
      <ul className="flex flex-col gap-0.5">
        {SECCIONES_AJUSTES.map((s) => {
          const href = `/panel/ajustes/${s.slug}`;
          return (
            <li key={s.slug}>
              <Link
                href={href}
                aria-current={
                  ruta === href ||
                  (ruta === "/panel/ajustes" &&
                    s.slug === SECCIONES_AJUSTES[0].slug)
                    ? "page"
                    : undefined
                }
                className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold text-chocolate-600 transition-colors hover:bg-crema-300/50 hover:text-chocolate aria-[current=page]:bg-fucsia-50 aria-[current=page]:text-fucsia-texto"
              >
                <IconoAjuste seccion={s.slug} />
                {s.titulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
