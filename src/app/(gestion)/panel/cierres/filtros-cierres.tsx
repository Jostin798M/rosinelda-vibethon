"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { Selector } from "@/components/ui/selector";

const ESTADOS = [
  { valor: "", texto: "Todos" },
  { valor: "por_revisar", texto: "Por revisar" },
  { valor: "falto", texto: "Faltó dinero" },
  { valor: "sobro", texto: "Sobró dinero" },
  { valor: "cuadro", texto: "Cuadró" },
  { valor: "abierta", texto: "Abiertas" },
];

/**
 * Filtros de los cierres: se aplican al cambiar cualquiera y quedan en
 * la dirección (se pueden compartir o volver atrás).
 */
export function FiltrosCierres({
  cajas,
  personas,
}: {
  cajas: { id: number; nombre: string }[];
  personas: { id: string; nombre: string }[];
}) {
  const router = useRouter();
  const ruta = usePathname();
  const params = useSearchParams();
  const [cargando, iniciar] = useTransition();
  const valor = (k: string) => params.get(k) ?? "";
  const cambiar = (k: string, v: string) => {
    const nuevos = new URLSearchParams(params);
    if (v) nuevos.set(k, v);
    else nuevos.delete(k);
    nuevos.delete("pagina");
    iniciar(() => router.replace(`${ruta}?${nuevos}`, { scroll: false }));
  };
  const hayFiltros = ["caja", "persona", "estado", "desde", "hasta"].some((k) =>
    params.get(k),
  );
  const etiqueta = "mb-1 block text-xs font-semibold text-chocolate-600";
  const fecha =
    "h-12 w-full rounded-xl border border-chocolate/20 bg-papel px-3 text-sm";

  return (
    <search
      aria-label="Filtrar cierres"
      aria-busy={cargando}
      className={`grid gap-3 rounded-2xl bg-crema-200/60 p-4 transition-opacity sm:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_9.5rem_9.5rem_auto] lg:items-end ${cargando ? "opacity-60" : ""}`}
    >
      <div>
        <span className={etiqueta}>Persona</span>
        <Selector
          etiqueta="Persona"
          valor={valor("persona")}
          alCambiar={(v) => cambiar("persona", v)}
          opciones={[
            { valor: "", texto: "Todas" },
            ...personas.map((p) => ({ valor: p.id, texto: p.nombre })),
          ]}
        />
      </div>
      <div>
        <span className={etiqueta}>Caja</span>
        <Selector
          etiqueta="Caja"
          valor={valor("caja")}
          alCambiar={(v) => cambiar("caja", v)}
          opciones={[
            { valor: "", texto: "Todas" },
            ...cajas.map((c) => ({ valor: String(c.id), texto: c.nombre })),
          ]}
        />
      </div>
      <div>
        <span className={etiqueta}>Estado</span>
        <Selector
          etiqueta="Estado"
          valor={valor("estado")}
          alCambiar={(v) => cambiar("estado", v)}
          opciones={ESTADOS}
        />
      </div>
      <label>
        <span className={etiqueta}>Desde</span>
        <input
          type="date"
          value={valor("desde")}
          max={valor("hasta") || undefined}
          onChange={(e) => cambiar("desde", e.target.value)}
          className={fecha}
        />
      </label>
      <label>
        <span className={etiqueta}>Hasta</span>
        <input
          type="date"
          value={valor("hasta")}
          min={valor("desde") || undefined}
          onChange={(e) => cambiar("hasta", e.target.value)}
          className={fecha}
        />
      </label>
      {hayFiltros ? (
        <Link
          href={ruta}
          scroll={false}
          className="grid h-12 place-items-center rounded-full px-4 text-sm font-semibold text-fucsia-700 hover:underline"
        >
          Quitar filtros
        </Link>
      ) : (
        <span className="hidden lg:block lg:w-28" />
      )}
    </search>
  );
}
