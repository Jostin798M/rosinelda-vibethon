import Link from "next/link";
import { DibujoMesa } from "@/components/caja/dibujo-mesa";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR } from "@/components/movimiento/tipos";
import { listarMesas } from "@/datos/mesas";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { pantallaSinCaja } from "../turno/sin-caja";

const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/** Las mesas de un vistazo: libres u ocupadas, con lo que llevan. */
export default async function PaginaMesas() {
  const { user } = await exigirPermiso("venta:crear");
  // Sin una caja abierta no hay dónde cobrar: primero se abre la caja.
  const sinCaja = await pantallaSinCaja();
  if (sinCaja) return sinCaja;
  const mesas = await listarMesas(db);
  const ocupadas = mesas.filter((m) => m.cuenta).length;
  return (
    <Escena>
      <div className="entrada mb-4 flex flex-wrap items-center justify-between gap-3 [--paso:1]">
        <p className="text-chocolate-600">
          {ocupadas === 0
            ? "Todas las mesas están libres."
            : `Ocupadas: ${ocupadas} de ${mesas.length}.`}
        </p>
        {puede(user.role, "mesas:gestionar") && (
          <Link
            href="/panel/caja/mesas/organizar"
            transitionTypes={AVANZAR}
            className="boton-suave h-10 text-sm"
          >
            Organizar mesas
          </Link>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {mesas.map((m, i) => (
          <li key={m.id} className="entrada" style={paso(i + 2)}>
            <Link
              href={`/panel/caja/mesas/${m.id}`}
              transitionTypes={AVANZAR}
              aria-label={`${m.nombre}: ${m.cuenta ? `ocupada, ${formatearDolares(m.cuenta.totalCentavos)}` : "libre"}`}
              className={`tarjeta-viva flex h-full flex-col rounded-[1.25rem] p-1.5 active:scale-[0.97] ${
                m.cuenta
                  ? "bg-fucsia-700 text-white"
                  : "bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
              }`}
            >
              <span
                className={`block h-24 rounded-[0.9rem] px-2 py-1.5 ${m.cuenta ? "bg-white/12" : "bg-crema"}`}
              >
                <DibujoMesa capacidad={m.capacidad} ocupada={!!m.cuenta} />
              </span>
              <span className="flex flex-1 flex-col justify-between gap-1 px-2 pt-2.5 pb-1.5">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="font-titulo text-xl leading-tight">
                    {m.nombre}
                  </span>
                  <span
                    className={`text-xs font-semibold ${m.cuenta ? "text-white/80" : "text-verde"}`}
                  >
                    {m.cuenta ? "Ocupada" : "Libre"}
                  </span>
                </span>
                {m.cuenta ? (
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="text-lg font-semibold tabular-nums">
                      {formatearDolares(m.cuenta.totalCentavos)}
                    </span>
                    <span className="text-xs text-white/80">
                      desde {hora.format(m.cuenta.abiertoEn)}
                    </span>
                  </span>
                ) : (
                  <span className="text-sm text-chocolate-600">
                    {m.capacidad} {m.capacidad === 1 ? "persona" : "personas"}
                  </span>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </Escena>
  );
}
