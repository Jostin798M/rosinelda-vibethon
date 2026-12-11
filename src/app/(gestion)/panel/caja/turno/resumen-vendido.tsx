import type { ResumenTurno } from "@/datos/cajas";
import { formatearDolares } from "@/lib/dinero";

const ventas = (n: number) => (n === 1 ? "1 venta" : `${n} ventas`);

/**
 * Lo vendido en el turno abierto de esta caja, por forma de pago. Son
 * ventas, no el efectivo del cajón: el cierre se sigue contando a ciegas
 * (no se muestran el fondo, las entradas ni las salidas sumadas).
 */
export function ResumenVendido({
  caja,
  r,
  yo,
}: {
  caja: string;
  r: ResumenTurno;
  /** Lo que cobré yo, si en la caja cobró más de una persona. */
  yo: { ventas: number; totalCentavos: number } | null;
}) {
  const total =
    r.efectivoCentavos + r.tarjetaCentavos + r.transferenciaCentavos;
  const efectivoVentas = r.ventas - r.tarjetaVentas - r.transferenciaVentas;
  const partes = [
    { nombre: "Efectivo", centavos: r.efectivoCentavos, n: efectivoVentas },
    { nombre: "Tarjeta", centavos: r.tarjetaCentavos, n: r.tarjetaVentas },
    {
      nombre: "Transferencia",
      centavos: r.transferenciaCentavos,
      n: r.transferenciaVentas,
    },
  ];
  return (
    <section
      aria-label={`Vendido en ${caja}`}
      className="grid gap-x-6 gap-y-2 rounded-3xl bg-papel px-4 py-3 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:grid-cols-[auto_1fr] sm:items-center sm:px-6 sm:py-4"
    >
      <div>
        <p className="text-xs text-chocolate-600 sm:text-sm">
          Vendido en {caja}
        </p>
        <p className="flex items-baseline gap-2">
          <span className="font-titulo text-2xl tabular-nums sm:text-3xl">
            {formatearDolares(total)}
          </span>
          <span className="text-sm text-chocolate-600">{ventas(r.ventas)}</span>
        </p>
      </div>
      <dl className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap sm:justify-end sm:gap-x-6">
        {partes.map((p) => (
          <div key={p.nombre} className="min-w-0">
            <dt className="truncate text-xs text-chocolate-600">{p.nombre}</dt>
            <dd className="font-semibold tabular-nums">
              {formatearDolares(p.centavos)}
              <span className="ml-1 text-xs font-normal text-chocolate-600 max-sm:hidden">
                {ventas(p.n)}
              </span>
            </dd>
          </div>
        ))}
        {yo && (
          <div className="min-w-0 sm:border-l sm:border-chocolate/10 sm:pl-6">
            <dt className="text-xs text-chocolate-600">Cobrado por ti</dt>
            <dd className="font-semibold tabular-nums">
              {formatearDolares(yo.totalCentavos)}
              <span className="ml-1 text-xs font-normal text-chocolate-600 max-sm:hidden">
                {ventas(yo.ventas)}
              </span>
            </dd>
          </div>
        )}
        {r.anuladas > 0 && (
          <div className="min-w-0">
            <dt className="text-xs text-chocolate-600">Anuladas</dt>
            <dd className="font-semibold text-fucsia-700 tabular-nums">
              {r.anuladas}
            </dd>
          </div>
        )}
      </dl>
    </section>
  );
}
