"use client";

import Link from "next/link";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { coincideBusqueda } from "@/lib/texto";

/** Lo mínimo de la otra pestaña para saber si la búsqueda coincide. */
export type Buscable = { nombre: string; texto: string };

/**
 * Solo administración: si en esta pestaña no hay nada con lo que busca
 * pero en la otra sí, ofrece ir allá con la misma búsqueda. La página
 * entra deslizándose desde el lado de esa pestaña.
 */
export function BuscarEnOtra({
  texto,
  otros,
  seccion,
  href,
  haciaAdelante,
}: {
  texto: string;
  otros: Buscable[] | null;
  seccion: string;
  href: string;
  /** La otra pestaña está a la derecha (Materia prima) o a la izquierda. */
  haciaAdelante: boolean;
}) {
  if (!otros || !texto.trim()) return null;
  const hallados = otros.filter((o) => coincideBusqueda(o.texto, texto));
  if (hallados.length === 0) return null;
  const nombres = hallados.slice(0, 3).map((o) => o.nombre);
  return (
    <div className="flex flex-col gap-3 rounded-2xl bg-papel px-5 py-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] animate-[aparecer_0.2s_var(--ease-suave)] sm:flex-row sm:items-center">
      <p className="min-w-0 flex-1 text-sm">
        Aquí no hay nada con «{texto.trim()}», pero en{" "}
        <span className="font-semibold">{seccion}</span>{" "}
        {hallados.length === 1
          ? "hay 1 coincidencia"
          : `hay ${hallados.length} coincidencias`}
        : {nombres.join(", ")}
        {hallados.length > 3 ? "…" : "."}
      </p>
      <Link
        href={`${href}?q=${encodeURIComponent(texto.trim())}`}
        transitionTypes={haciaAdelante ? AVANZAR : VOLVER}
        className="inline-flex h-11 shrink-0 items-center justify-center rounded-full bg-chocolate px-5 text-sm font-semibold text-crema transition-transform active:scale-[0.98]"
      >
        Buscar en {seccion}
      </Link>
    </div>
  );
}
