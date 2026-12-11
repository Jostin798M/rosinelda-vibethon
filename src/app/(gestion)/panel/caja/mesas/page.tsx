import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR } from "@/components/movimiento/tipos";
import { listarMesas } from "@/datos/mesas";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";

const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/** Las mesas de un vistazo: libres u ocupadas, con lo que llevan. */
export default async function PaginaMesas() {
  await exigirPermiso("venta:crear");
  const mesas = await listarMesas(db);
  const ocupadas = mesas.filter((m) => m.cuenta).length;
  return (
    <Escena>
      <p className="entrada mb-4 text-chocolate-600 [--paso:1]">
        {ocupadas === 0
          ? "Todas las mesas están libres."
          : `Ocupadas: ${ocupadas} de ${mesas.length}.`}
      </p>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {mesas.map((m, i) => (
          <li key={m.id} className="entrada" style={paso(i + 2)}>
            <Link
              href={`/panel/caja/mesas/${m.id}`}
              transitionTypes={AVANZAR}
              aria-label={`${m.nombre}: ${m.cuenta ? `ocupada, ${formatearDolares(m.cuenta.totalCentavos)}` : "libre"}`}
              className={`flex h-full min-h-32 flex-col justify-between rounded-3xl border p-4 transition-[transform,border-color] active:scale-[0.97] ${
                m.cuenta
                  ? "border-fucsia-700/30 bg-fucsia-50 hover:border-fucsia-700"
                  : "border-chocolate/10 bg-white hover:border-chocolate/40"
              }`}
            >
              <span className="flex items-start justify-between gap-2">
                <span className="font-titulo text-2xl">{m.nombre}</span>
                <span
                  className={`mt-1.5 size-2.5 shrink-0 rounded-full ${m.cuenta ? "bg-fucsia-700" : "bg-verde"}`}
                  aria-hidden
                />
              </span>
              {m.cuenta ? (
                <span className="space-y-0.5">
                  <span className="block text-xl font-semibold tabular-nums">
                    {formatearDolares(m.cuenta.totalCentavos)}
                  </span>
                  <span className="block text-sm text-chocolate-600">
                    {m.cuenta.productos}{" "}
                    {m.cuenta.productos === 1 ? "producto" : "productos"} ·
                    desde {hora.format(m.cuenta.abiertoEn)}
                  </span>
                </span>
              ) : (
                <span className="text-sm text-chocolate-600">Libre</span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </Escena>
  );
}
