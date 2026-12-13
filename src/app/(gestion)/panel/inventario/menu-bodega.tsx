"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const SUBSECCIONES = [
  {
    href: "/panel/inventario",
    titulo: "Productos",
    detalle: "Lo que se vende y las partes de «Armar helado»",
    soloBodega: false,
  },
  {
    href: "/panel/inventario/materia-prima",
    titulo: "Inventario",
    detalle: "La materia prima: qué hay y qué reponer",
    soloBodega: true,
  },
  {
    href: "/panel/inventario/historial",
    titulo: "Historial",
    detalle: "Lo que entró y salió, día por día",
    soloBodega: true,
  },
] as const;

/** La subsección de Bodega a la que pertenece una ruta. */
export function subseccionDe(ruta: string) {
  if (ruta.startsWith("/panel/inventario/historial"))
    return "/panel/inventario/historial";
  return ruta === "/panel/inventario" ||
    ruta.startsWith("/panel/inventario/producto")
    ? "/panel/inventario"
    : "/panel/inventario/materia-prima";
}

/**
 * Submenú de Bodega, como el de Ajustes: a la izquierda en el computador
 * grande y arriba, en dos botones, en pantallas más chicas.
 */
export function MenuBodega({ veBodega }: { veBodega: boolean }) {
  const actual = subseccionDe(usePathname());
  const items = SUBSECCIONES.filter((s) => veBodega || !s.soloBodega);
  if (items.length < 2) return null;
  return (
    <nav
      aria-label="Secciones de bodega"
      // En pastillas (laptop/tablet) deja libre la esquina de la campana y
      // el modo oscuro, que van arriba a la derecha.
      className="lg:max-xl:mr-28 xl:sticky xl:top-6"
    >
      <ul className="flex gap-1 rounded-full bg-crema-200/70 p-1 xl:flex-col xl:gap-0.5 xl:rounded-none xl:bg-transparent xl:p-0">
        {items.map((s) => (
          <li key={s.href} className="max-xl:flex-1">
            <Link
              href={s.href}
              aria-current={actual === s.href ? "page" : undefined}
              className="flex flex-col rounded-full px-4 py-2 text-center text-sm font-semibold text-chocolate-600 transition-colors hover:text-chocolate aria-[current=page]:bg-chocolate aria-[current=page]:text-crema xl:rounded-xl xl:px-3 xl:py-2.5 xl:text-left xl:hover:bg-crema-300/50 xl:aria-[current=page]:bg-fucsia-50 xl:aria-[current=page]:text-fucsia-texto"
            >
              {s.titulo}
              <span className="font-normal text-xs opacity-90 max-xl:hidden">
                {s.detalle}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
