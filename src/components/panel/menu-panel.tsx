"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

type Enlace = { href: string; titulo: string };

/** Menú del panel: lista vertical en computador, fila desplazable en el celular. */
export function MenuPanel({ enlaces }: { enlaces: Enlace[] }) {
  const ruta = usePathname();
  return (
    <nav aria-label="Secciones del panel">
      <ul className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-col lg:px-0">
        {enlaces.map(({ href, titulo }) => {
          const activa =
            href === "/panel" ? ruta === href : ruta.startsWith(href);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={activa ? "page" : undefined}
                className="block rounded-full px-4 py-2 text-sm font-semibold text-chocolate-600 transition-colors hover:bg-crema-300/60 hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema lg:rounded-xl"
              >
                {titulo}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
