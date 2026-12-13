import Link from "next/link";
import { notFound } from "next/navigation";
import { AvisarPreparacion } from "@/components/caja/avisar-preparacion";
import { Comprobante } from "@/components/factura/comprobante";
import { Escena } from "@/components/movimiento/escena";
import { AVANZAR, VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { puestoDe } from "@/datos/cajas";
import { ordenDeVenta } from "@/datos/preparacion";
import { facturaCompleta } from "@/datos/ventas";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { qrDeFactura } from "@/lib/factura-publica";
import { textoDePara } from "@/lib/pedido-web";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { AnularFactura, BotonImprimir } from "./acciones-factura";

export const metadata = { title: "Factura" };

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
  const qr = qrDeFactura(f.id);
  const orden = recienCobrada ? await ordenDeVenta(db, f.ventaId) : null;
  return (
    <Escena>
      <div className="max-w-3xl space-y-6">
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
              {orden && <AvisarPreparacion />}
              {orden && (
                <p className="font-titulo text-3xl tabular-nums">
                  Orden #{orden.numero}
                  <span className="ml-2 font-sans text-base text-chocolate-600">
                    {orden.programadaPara
                      ? `${orden.entrega === "domicilio" ? "sale a domicilio" : "lista"} para ${textoDePara(orden.programadaPara.getTime())}`
                      : `lista en unos ${Math.max(1, Math.round(orden.estimadoSeg / 60))} min`}
                  </span>
                </p>
              )}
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

        <div className="entrada [--paso:1]">
          <Comprobante f={f} qr={qr} />
        </div>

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
