import Link from "next/link";
import { analisisDelNegocio } from "@/datos/analisis";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";

const tarjeta =
  "rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:p-6";

/**
 * Entrada al análisis desde el inicio: lo que se perdió en el mes y qué
 * comprar ya. El detalle está en /panel/analisis.
 */
export async function EntradaAnalisis() {
  const a = await analisisDelNegocio(db, { dias: 28 });
  const r = a.resumen;
  const perdido =
    r.mermaCentavos + r.sinExplicarCentavos + r.vencidoEnBodegaCentavos;
  const ya = a.comprar.filter((c) => c.urgencia === "ya");
  return (
    <Link
      href="/panel/analisis"
      className={`${tarjeta} group grid gap-4 transition-shadow hover:shadow-[0_0_0_1px_rgb(61_28_12/0.2)] md:grid-cols-[1.2fr_1fr_1fr_auto] md:items-center`}
    >
      <span>
        <span className="block font-titulo text-xl">Dónde se pierde plata</span>
        <span className="mt-0.5 block text-sm text-chocolate-600">
          Mermas, compras, vencimientos, pronóstico y margen por producto.
        </span>
      </span>
      <span>
        <span className="block text-sm text-chocolate-600">
          Perdido en 28 días
        </span>
        <span className="block font-titulo text-3xl tabular-nums">
          {formatearDolares(perdido)}
        </span>
      </span>
      <span>
        <span className="block text-sm text-chocolate-600">Comprar ya</span>
        <span className="block truncate font-semibold">
          {ya.length === 0
            ? "Nada urgente"
            : ya
                .slice(0, 3)
                .map((c) => c.nombre)
                .join(", ") + (ya.length > 3 ? ` y ${ya.length - 3} más` : "")}
        </span>
      </span>
      <span className="text-sm font-semibold text-fucsia-700 group-hover:underline underline-offset-4">
        Ver análisis
      </span>
    </Link>
  );
}

export function EntradaAnalisisCargando() {
  return <div aria-hidden="true" className={`${tarjeta} h-28 animate-pulse`} />;
}
