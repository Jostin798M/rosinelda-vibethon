"use client";

import Link from "next/link";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { coincideBusqueda } from "@/lib/texto";

/** Lo mínimo de otra pestaña para saber si la búsqueda coincide. */
export type Buscable = { nombre: string; texto: string };

export type OtraSeccion = {
  seccion: string;
  href: string;
  otros: Buscable[];
  /** Está a la derecha de esta pestaña (entra deslizándose desde allí). */
  haciaAdelante: boolean;
};

/**
 * Si en esta pestaña no hay nada con lo que busca pero en otra sí,
 * ofrece ir allá con la misma búsqueda.
 */
export function BuscarEnOtra({
  texto,
  secciones,
}: {
  texto: string;
  secciones: OtraSeccion[];
}) {
  const t = texto.trim();
  if (!t) return null;
  const con = secciones
    .map((s) => ({
      ...s,
      hallados: s.otros.filter((o) => coincideBusqueda(o.texto, t)),
    }))
    .filter((s) => s.hallados.length > 0);
  if (con.length === 0) return null;
  return (
    <div className="space-y-3 rounded-2xl bg-papel px-5 py-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] animate-[aparecer_0.2s_var(--ease-suave)]">
      <p className="text-sm">Aquí no hay nada con «{t}».</p>
      {con.map((s) => (
        <div
          key={s.href}
          className="flex flex-col gap-2 sm:flex-row sm:items-center"
        >
          <p className="min-w-0 flex-1 text-sm text-chocolate-600">
            En <span className="font-semibold text-chocolate">{s.seccion}</span>
            :{" "}
            {s.hallados
              .slice(0, 3)
              .map((o) => o.nombre)
              .join(", ")}
            {s.hallados.length > 3 ? ` y ${s.hallados.length - 3} más` : ""}
          </p>
          <Link
            href={`${s.href}?q=${encodeURIComponent(t)}`}
            transitionTypes={s.haciaAdelante ? AVANZAR : VOLVER}
            className="inline-flex h-10 shrink-0 items-center justify-center self-start rounded-full bg-chocolate px-5 text-sm font-semibold text-crema transition-transform active:scale-[0.98] sm:self-auto"
          >
            Buscar en {s.seccion}
          </Link>
        </div>
      ))}
    </div>
  );
}
