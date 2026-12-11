"use client";

import Link from "next/link";
import { useDeferredValue, useState } from "react";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR } from "@/components/movimiento/tipos";
import { claseCampo } from "@/components/ui/formulario";
import type { Unidad } from "@/db/esquema";
import { formatearCantidad } from "@/lib/cantidades";
import { Nivel } from "./nivel";

export type InsumoFila = {
  id: number;
  nombre: string;
  unidad: Unidad;
  stockActual: number;
  stockMinimo: number;
  activo: boolean;
  bajoMinimo: boolean;
  productosQueLoUsan: number;
};

/** Sin tildes ni mayúsculas, para buscar «guanabana» y encontrar «Guanábana». */
const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function ListaInsumos({ insumos }: { insumos: InsumoFila[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [soloBajos, setSoloBajos] = useState(false);
  const texto = normalizar(useDeferredValue(busqueda));
  const bajos = insumos.filter((i) => i.bajoMinimo).length;
  const visibles = insumos.filter(
    (i) =>
      (!soloBajos || i.bajoMinimo) &&
      (!texto || normalizar(i.nombre).includes(texto)),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="search"
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar insumo…"
          aria-label="Buscar insumo"
          className={`${claseCampo} sm:max-w-xs`}
        />
        <button
          type="button"
          aria-pressed={soloBajos}
          onClick={() => setSoloBajos((v) => !v)}
          className="h-12 rounded-full border border-chocolate/20 px-5 text-sm font-semibold transition-colors hover:border-fucsia-700 aria-pressed:border-fucsia-700 aria-pressed:bg-fucsia-50 aria-pressed:text-fucsia-700"
        >
          Bajo el mínimo · {bajos}
        </button>
      </div>

      {visibles.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-10 text-center text-chocolate-600">
          {soloBajos
            ? "Ningún insumo está bajo el mínimo."
            : "No hay insumos con ese nombre."}
        </p>
      ) : (
        <ul className="divide-y divide-chocolate/10 overflow-hidden rounded-2xl border border-chocolate/10 bg-white">
          {visibles.map((i, n) => (
            <li key={i.id} className="entrada" style={paso(n + 1)}>
              <Link
                href={`/panel/inventario/${i.id}`}
                transitionTypes={AVANZAR}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 px-5 py-4 transition-colors hover:bg-crema/60 sm:grid-cols-[1fr_9rem_8rem]"
              >
                <span className="min-w-0">
                  <span
                    className={`block truncate font-semibold ${i.activo ? "" : "text-chocolate-600 line-through"}`}
                  >
                    {i.nombre}
                  </span>
                  <span className="block text-sm text-chocolate-600">
                    {i.bajoMinimo ? (
                      <span className="font-semibold text-fucsia-700">
                        Bajo el mínimo
                      </span>
                    ) : (
                      `Mínimo ${formatearCantidad(i.stockMinimo, i.unidad)}`
                    )}
                    {" · "}
                    {i.productosQueLoUsan === 1
                      ? "1 producto"
                      : `${i.productosQueLoUsan} productos`}
                  </span>
                </span>
                <span className="text-right font-semibold tabular-nums sm:order-last">
                  {formatearCantidad(i.stockActual, i.unidad)}
                </span>
                <span className="col-span-2 sm:col-span-1">
                  <Nivel actual={i.stockActual} minimo={i.stockMinimo} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
