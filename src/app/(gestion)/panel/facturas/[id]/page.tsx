import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { puestoDe } from "@/datos/cajas";
import { facturaCompleta } from "@/datos/ventas";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { AnularFactura, BotonImprimir } from "./acciones-factura";

export const metadata = { title: "Factura" };

const fecha = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Guayaquil",
});

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

export default async function PaginaFactura({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ nueva?: string; vuelto?: string }>;
}) {
  const { user } = await exigirPermiso("factura:consultar");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const [f, q] = await Promise.all([facturaCompleta(db, id), searchParams]);
  if (!f) notFound();
  // El cajero solo abre las facturas de su turno abierto.
  if (!puede(user.role, "resumen:local")) {
    const puesto = await puestoDe(db, user.id);
    if (!puesto || f.venta.turnoId !== puesto.turnoId) notFound();
  }

  const recienCobrada = q.nueva === "1" && f.estado === "emitida";
  const vuelto = Number(q.vuelto);
  const anulada = f.estado === "anulada";

  return (
    <Escena>
      <div className="max-w-2xl space-y-6">
        {!recienCobrada && (
          <Link
            href="/panel/facturas"
            transitionTypes={VOLVER}
            className="entrada inline-flex items-center gap-1 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700 print:hidden"
          >
            <Flecha direccion="izquierda" className="mr-1" />
            Todas las facturas
          </Link>
        )}
        {recienCobrada && (
          <output className="entrada flex flex-wrap items-center justify-between gap-4 rounded-3xl bg-verde/10 p-5 print:hidden">
            <div>
              <p className="text-lg font-semibold text-verde">Cobrado</p>
              {Number.isSafeInteger(vuelto) && vuelto > 0 && (
                <p className="font-titulo text-3xl tabular-nums">
                  Vuelto: {formatearDolares(vuelto)}
                </p>
              )}
            </div>
            <Link
              href={f.mesa ? "/panel/caja/mesas" : "/panel/caja"}
              transitionTypes={AVANZAR}
              className="rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white hover:bg-fucsia"
            >
              {f.mesa ? "Volver a las mesas" : "Nueva venta"}
            </Link>
          </output>
        )}

        <article
          aria-label={`Factura ${f.numeroCompleto}`}
          className="entrada relative overflow-hidden rounded-3xl border border-chocolate/10 bg-papel p-6 [--paso:1] sm:p-8 print:rounded-none print:border-0 print:p-0"
        >
          {anulada && (
            <p
              aria-hidden
              className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center font-titulo text-7xl text-fucsia-700/15"
            >
              ANULADA
            </p>
          )}
          <header className="flex flex-col gap-4 border-b border-chocolate/10 pb-5 sm:flex-row sm:justify-between print:flex-row print:justify-between">
            <div>
              <p className="font-titulo text-2xl">{f.local.razonSocial}</p>
              <p className="text-sm text-chocolate-600">RUC {f.local.ruc}</p>
              <p className="text-sm text-chocolate-600">
                {f.local.direccion}, {f.local.ciudad}
              </p>
            </div>
            <div className="shrink-0 sm:text-right print:text-right">
              <p className="text-sm font-semibold tracking-wide uppercase">
                Factura
              </p>
              <p className="font-mono text-lg">{f.numeroCompleto}</p>
              <p className="text-sm text-chocolate-600">
                {fecha.format(f.emitidaEn)}
              </p>
            </div>
          </header>

          <dl className="grid gap-x-6 gap-y-1 border-b border-chocolate/10 py-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="inline text-chocolate-600">Cliente: </dt>
              <dd className="inline font-semibold">{f.clienteNombre}</dd>
            </div>
            <div>
              <dt className="inline text-chocolate-600">Identificación: </dt>
              <dd className="inline">{f.clienteIdentificacion}</dd>
            </div>
            <div>
              <dt className="inline text-chocolate-600">Cobró: </dt>
              <dd className="inline">{f.venta.usuario.name}</dd>
            </div>
            {f.venta.caja && (
              <div>
                <dt className="inline text-chocolate-600">Caja: </dt>
                <dd className="inline">{f.venta.caja.nombre}</dd>
              </div>
            )}
            {f.mesa && (
              <div>
                <dt className="inline text-chocolate-600">Mesa: </dt>
                <dd className="inline">{f.mesa}</dd>
              </div>
            )}
          </dl>

          <table className="w-full text-sm tabular-nums">
            <thead>
              <tr className="text-left text-chocolate-600">
                <th className="py-3 font-normal">Cant.</th>
                <th className="py-3 font-normal">Producto</th>
                <th className="py-3 text-right font-normal">P. unit.</th>
                <th className="py-3 text-right font-normal">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-chocolate/5">
              {f.venta.detalle.map((d) => (
                <tr key={d.id}>
                  <td className="py-2">{d.cantidad}</td>
                  <td className="py-2">
                    {d.nombreProducto}
                    {d.promocionTitulo && (
                      <span className="block text-xs text-fucsia-700">
                        Promoción «{d.promocionTitulo}»
                        {d.precioNormalCentavos != null &&
                          ` · antes ${formatearDolares(d.precioNormalCentavos)}`}
                      </span>
                    )}
                  </td>
                  <td className="py-2 text-right">
                    {formatearDolares(d.precioUnitarioCentavos)}
                  </td>
                  <td className="py-2 text-right">
                    {formatearDolares(d.totalCentavos)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {f.venta.notas && (
            <div className="mt-4 rounded-2xl bg-crema-200/60 px-4 py-3 text-sm print:bg-transparent print:px-0">
              <p className="font-semibold">Notas</p>
              <ul className="mt-1 space-y-0.5 text-chocolate-700">
                {f.venta.notas.split(" · ").map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            </div>
          )}

          <dl className="mt-4 ml-auto max-w-xs space-y-1 border-t border-chocolate/10 pt-4 text-sm tabular-nums">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatearDolares(f.subtotalCentavos)}</dd>
            </div>
            {f.descuentoCentavos > 0 && (
              <div className="flex justify-between">
                <dt>Descuento</dt>
                <dd>−{formatearDolares(f.descuentoCentavos)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>IVA {f.ivaBp / 100} %</dt>
              <dd>{formatearDolares(f.ivaCentavos)}</dd>
            </div>
            <div className="flex justify-between pt-1 text-lg font-semibold">
              <dt>Total</dt>
              <dd>{formatearDolares(f.totalCentavos)}</dd>
            </div>
          </dl>

          <p className="mt-5 text-sm text-chocolate-600">
            Forma de pago: {FORMA_PAGO[f.formaPago]}
            {f.pago?.tarjetaUltimos4 &&
              ` · ${f.pago.tarjetaMarca} terminada en ${f.pago.tarjetaUltimos4}`}
            {f.pago?.referencia &&
              (f.formaPago === "tarjeta"
                ? ` · Datáfono, autorización ${f.pago.referencia}`
                : ` · Ref. ${f.pago.referencia}`)}
            {f.pago?.recibidoCentavos != null &&
              ` · Recibido ${formatearDolares(f.pago.recibidoCentavos)}, vuelto ${formatearDolares(f.pago.vueltoCentavos ?? 0)}`}
          </p>
          {f.pago?.comprobanteUrl && (
            <a
              href={f.pago.comprobanteUrl}
              target="_blank"
              rel="noopener"
              className="mt-3 inline-flex items-center gap-3 rounded-2xl border border-chocolate/15 p-2 pr-4 text-sm font-semibold hover:border-chocolate print:hidden"
            >
              {/* biome-ignore lint/performance/noImgElement: miniatura del comprobante subido, sin optimizar */}
              <img
                src={f.pago.comprobanteUrl}
                alt=""
                className="size-14 rounded-xl object-cover object-top"
              />
              Ver comprobante de la transferencia
            </a>
          )}
          {anulada && (
            <p className="mt-3 rounded-xl bg-fucsia-50 px-4 py-3 text-sm text-fucsia-700">
              Anulada: {f.motivoAnulacion}
            </p>
          )}
          <p className="mt-6 text-xs text-chocolate-600">
            Comprobante de demostración, sin validez tributaria (no se envía al
            SRI).
          </p>
        </article>

        <div className="entrada flex flex-wrap items-start gap-2 [--paso:2] print:hidden">
          <BotonImprimir />
          {!anulada && puede(user.role, "factura:anular") && (
            <AnularFactura ventaId={f.ventaId} />
          )}
        </div>
      </div>
    </Escena>
  );
}
