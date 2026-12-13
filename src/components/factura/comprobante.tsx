import Image from "next/image";
import type { ReactNode } from "react";
import type { facturaCompleta } from "@/datos/ventas";
import { formatearDolares } from "@/lib/dinero";
import { urlMedio } from "@/lib/medios";

const fecha = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "America/Guayaquil",
});

const fechaCorta = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "short",
  timeZone: "America/Guayaquil",
});

/** Así se nombra en la factura cada tipo de identificación. */
const TIPO_ID = {
  consumidor_final: "Identificación",
  cedula: "Cédula",
  ruc: "R.U.C.",
  pasaporte: "Pasaporte",
} as Record<string, string>;

const codigo = (id: number | null) =>
  id == null ? "—" : `P${String(id).padStart(4, "0")}`;

function Dato({
  etiqueta,
  fuerte,
  children,
}: {
  etiqueta: string;
  fuerte?: boolean;
  children: ReactNode;
}) {
  return (
    <div>
      <dt className="inline text-chocolate-600">{etiqueta}: </dt>
      <dd className={`inline ${fuerte ? "font-semibold" : ""}`}>{children}</dd>
    </div>
  );
}

function Total({
  etiqueta,
  children,
}: {
  etiqueta: string;
  children: ReactNode;
}) {
  return (
    <div className="flex justify-between gap-3 border-b border-chocolate/10 py-1.5">
      <dt className="text-chocolate-600">{etiqueta}</dt>
      <dd>{children}</dd>
    </div>
  );
}

const FORMA_PAGO = {
  efectivo: "Efectivo",
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
} as const;

export type FacturaCompleta = NonNullable<
  Awaited<ReturnType<typeof facturaCompleta>>
>;

/**
 * La factura impresa: la misma en el panel y en la consulta pública del
 * cliente. En la pública no salen quién cobró ni el comprobante subido.
 */
export function Comprobante({
  f,
  publica = false,
  qr,
}: {
  f: FacturaCompleta;
  publica?: boolean;
  qr?: { svg: string; enlace: string } | null;
}) {
  const anulada = f.estado === "anulada";
  const cliente = f.venta.cliente;
  const detalleDePago = [
    f.pago?.tarjetaUltimos4 &&
      `${f.pago.tarjetaMarca} terminada en ${f.pago.tarjetaUltimos4}`,
    f.pago?.referencia &&
      (f.formaPago === "tarjeta"
        ? `Datáfono, autorización ${f.pago.referencia}`
        : `Ref. ${f.pago.referencia}`),
    f.pago?.recibidoCentavos != null &&
      `Recibido ${formatearDolares(f.pago.recibidoCentavos)}, vuelto ${formatearDolares(f.pago.vueltoCentavos ?? 0)}`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      aria-label={`Factura ${f.numeroCompleto}`}
      className="relative overflow-hidden rounded-3xl border border-chocolate/10 bg-papel p-5 text-sm sm:p-8 print:rounded-none print:border-0 print:p-0 print:text-[11px]"
    >
      {anulada && (
        <p
          aria-hidden
          className="pointer-events-none absolute inset-0 grid -rotate-12 place-items-center font-titulo text-8xl text-fucsia-700/15"
        >
          ANULADA
        </p>
      )}

      <header className="grid gap-4 sm:grid-cols-[1fr_17rem] print:grid-cols-[1fr_17rem]">
        <div className="flex gap-4">
          <Image
            src={urlMedio("sitio/logo-insignia.png")}
            alt=""
            width={72}
            height={72}
            className="size-16 shrink-0 rounded-full sm:size-[4.5rem]"
          />
          <div className="min-w-0 space-y-0.5">
            <p className="font-titulo text-3xl leading-none">
              {f.local.nombre}
            </p>
            <p className="pt-1 font-semibold">{f.local.razonSocial}</p>
            <dl className="space-y-0.5">
              <Dato etiqueta="Dirección matriz">
                {f.local.direccion}, {f.local.ciudad}
              </Dato>
              {f.local.telefono && (
                <Dato etiqueta="Teléfono">{f.local.telefono}</Dato>
              )}
              {f.local.correo && (
                <Dato etiqueta="Correo">{f.local.correo}</Dato>
              )}
              <Dato etiqueta="Obligado a llevar contabilidad">No</Dato>
            </dl>
          </div>
        </div>
        <div className="rounded-2xl border border-chocolate/20 p-4 print:rounded-md">
          <p className="font-semibold">R.U.C. {f.local.ruc}</p>
          <p className="mt-2 font-titulo text-2xl tracking-wide">FACTURA</p>
          <p className="font-mono text-base">No. {f.numeroCompleto}</p>
          <dl className="mt-2 space-y-0.5 text-xs">
            <Dato etiqueta="Emisión">{fecha.format(f.emitidaEn)}</Dato>
            <Dato etiqueta="Ambiente">Demostración</Dato>
            <Dato etiqueta="Tipo de emisión">Normal</Dato>
          </dl>
        </div>
      </header>

      <dl className="mt-5 grid gap-x-6 gap-y-1 rounded-2xl border border-chocolate/20 p-4 sm:grid-cols-2 print:grid-cols-2 print:rounded-md">
        <Dato etiqueta="Cliente" fuerte>
          {f.clienteNombre}
        </Dato>
        <Dato
          etiqueta={
            cliente ? TIPO_ID[cliente.tipoIdentificacion] : "Identificación"
          }
        >
          {f.clienteIdentificacion}
        </Dato>
        {cliente?.direccion && (
          <Dato etiqueta="Dirección">{cliente.direccion}</Dato>
        )}
        {cliente?.telefono && (
          <Dato etiqueta="Teléfono">{cliente.telefono}</Dato>
        )}
        {cliente?.correo && <Dato etiqueta="Correo">{cliente.correo}</Dato>}
        <Dato etiqueta="Fecha de emisión">
          {fechaCorta.format(f.emitidaEn)}
        </Dato>
      </dl>

      <div className="mt-5">
        <table className="w-full tabular-nums">
          <thead>
            <tr className="border-y border-chocolate/20 text-left text-xs tracking-wide text-chocolate-600 uppercase">
              <th className="py-2 pr-2 font-semibold max-sm:hidden print:table-cell">
                Cód.
              </th>
              <th className="py-2 pr-2 font-semibold">Cant.</th>
              <th className="py-2 pr-2 font-semibold">Descripción</th>
              <th className="py-2 pr-2 text-right font-semibold">P. unit.</th>
              <th className="py-2 pr-2 text-right font-semibold max-sm:hidden print:table-cell">
                Desc.
              </th>
              <th className="py-2 text-right font-semibold">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-chocolate/10">
            {f.venta.detalle.map((d) => {
              const rebaja =
                d.precioNormalCentavos != null
                  ? (d.precioNormalCentavos - d.precioUnitarioCentavos) *
                    d.cantidad
                  : 0;
              return (
                <tr key={d.id} className="align-top">
                  <td className="py-2 pr-2 font-mono text-xs text-chocolate-600 max-sm:hidden print:table-cell">
                    {codigo(d.productoId)}
                  </td>
                  <td className="py-2 pr-2">{d.cantidad}</td>
                  <td className="py-2 pr-2">
                    {d.nombreProducto}
                    {d.promocionTitulo && (
                      <span className="block text-xs text-fucsia-texto print:text-chocolate-600">
                        Promoción «{d.promocionTitulo}»
                      </span>
                    )}
                  </td>
                  <td className="py-2 pr-2 text-right">
                    {formatearDolares(
                      d.precioNormalCentavos ?? d.precioUnitarioCentavos,
                    )}
                  </td>
                  <td className="py-2 pr-2 text-right max-sm:hidden print:table-cell">
                    {rebaja > 0 ? formatearDolares(rebaja) : "—"}
                  </td>
                  <td className="py-2 text-right">
                    {formatearDolares(d.totalCentavos)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="mt-5 grid gap-5 border-t border-chocolate/20 pt-5 sm:grid-cols-[1fr_16rem] print:grid-cols-[1fr_16rem]">
        <div className="space-y-4">
          <section className="rounded-2xl border border-chocolate/20 p-4 print:rounded-md">
            <h2 className="font-sans text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
              Información adicional
            </h2>
            <dl className="mt-2 space-y-0.5">
              {!publica && <Dato etiqueta="Cobró">{f.venta.usuario.name}</Dato>}
              {f.venta.caja && (
                <Dato etiqueta="Caja">{f.venta.caja.nombre}</Dato>
              )}
              {f.mesa && <Dato etiqueta="Mesa">{f.mesa}</Dato>}
              {f.venta.notas && <Dato etiqueta="Notas">{f.venta.notas}</Dato>}
            </dl>
          </section>
          <table className="w-full tabular-nums">
            <thead>
              <tr className="border-y border-chocolate/20 text-left text-xs tracking-wide text-chocolate-600 uppercase">
                <th className="py-2 font-semibold">Forma de pago</th>
                <th className="py-2 text-right font-semibold">Valor</th>
              </tr>
            </thead>
            <tbody>
              <tr className="align-top">
                <td className="py-2 pr-2">
                  {FORMA_PAGO[f.formaPago]}
                  <span className="block text-xs text-chocolate-600">
                    {detalleDePago}
                  </span>
                </td>
                <td className="py-2 text-right">
                  {formatearDolares(f.totalCentavos)}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <dl className="self-start tabular-nums">
          <Total etiqueta={`Subtotal ${f.ivaBp / 100} %`}>
            {formatearDolares(f.subtotalCentavos)}
          </Total>
          <Total etiqueta="Subtotal 0 %">{formatearDolares(0)}</Total>
          <Total
            etiqueta={
              f.venta.canjePuntos ? "Descuento (helado gratis)" : "Descuento"
            }
          >
            {formatearDolares(f.descuentoCentavos)}
          </Total>
          <Total etiqueta="Subtotal sin impuestos">
            {formatearDolares(f.subtotalCentavos - f.descuentoCentavos)}
          </Total>
          <Total etiqueta={`IVA ${f.ivaBp / 100} %`}>
            {formatearDolares(f.ivaCentavos)}
          </Total>
          <div className="mt-1 flex justify-between gap-3 rounded-xl bg-chocolate px-3 py-2 text-base font-semibold text-crema print:rounded-none print:border-y-2 print:border-chocolate print:bg-transparent print:px-0 print:text-chocolate">
            <dt>Valor total</dt>
            <dd>{formatearDolares(f.totalCentavos)}</dd>
          </div>
        </dl>
      </div>

      {f.puntos && !anulada && (
        <p className="mt-4 rounded-xl border border-dashed border-chocolate/25 px-4 py-3 text-sm print:rounded-none">
          <span className="font-semibold">Tarjeta de sellos: </span>
          {f.puntos.premios > 0
            ? "completa. En la próxima compra, un helado gratis."
            : `${f.puntos.compras} de 10 compras. Le faltan ${f.puntos.faltan} para un helado gratis.`}
        </p>
      )}
      {!publica && f.pago?.comprobanteUrl && (
        <a
          href={f.pago.comprobanteUrl}
          target="_blank"
          rel="noopener"
          className="mt-4 inline-flex items-center gap-3 rounded-2xl border border-chocolate/15 p-2 pr-4 text-sm font-semibold hover:border-chocolate print:hidden"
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
        <p className="mt-4 rounded-xl bg-fucsia-50 px-4 py-3 text-fucsia-texto print:border print:border-chocolate print:bg-transparent print:text-chocolate">
          Anulada: {f.motivoAnulacion}
        </p>
      )}
      {qr && (
        <div className="mt-6 flex items-center gap-4 rounded-2xl border border-chocolate/20 p-3 print:rounded-md">
          <div
            role="img"
            aria-label="Código QR para consultar esta factura"
            className="size-24 shrink-0 rounded-lg bg-white p-1 [&_svg]:size-full"
            // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG generado aquí por uqr a partir de un enlace propio
            dangerouslySetInnerHTML={{ __html: qr.svg }}
          />
          <p className="text-xs text-chocolate-600">
            <span className="block text-sm font-semibold text-chocolate">
              Consulta tu factura
            </span>
            Escanea el código con la cámara del celular para verla cuando
            quieras.
            <span className="mt-1 block break-all font-mono text-[10px]">
              {qr.enlace}
            </span>
          </p>
        </div>
      )}
      <p className="mt-6 border-t border-dashed border-chocolate/20 pt-3 text-center text-xs text-chocolate-600">
        Comprobante de demostración, sin validez tributaria: no se envía al SRI
        ni tiene número de autorización.
        {f.local.eslogan && (
          <span className="mt-1 block font-titulo text-base text-chocolate italic">
            {f.local.eslogan}
          </span>
        )}
      </p>
    </article>
  );
}
