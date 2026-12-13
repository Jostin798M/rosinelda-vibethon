"use client";

import { useState } from "react";
import { Cobro } from "@/components/caja/cobro";
import {
  CampoNota,
  CatalogoCaja,
  contarUnidades,
  ListaPedido,
  type ProductoCaja,
  usePedido,
} from "@/components/caja/pedido";
import {
  AvisoPedidoWeb,
  type PedidoWeb,
  usePedidoWeb,
} from "@/components/caja/pedido-web";
import { Flotante } from "@/components/ui/flotante";
import type { CuentaBancaria } from "@/datos/cuentas-bancarias";
import { calcularTotales, formatearDolares } from "@/lib/dinero";
import { ENTREGAS, type Entrega, textoDePara } from "@/lib/pedido-web";
import { cobrarVentaRapida } from "./acciones";

export function VentaRapida({
  productos,
  ivaBp,
  cuentas,
  pedidoWeb = null,
}: {
  productos: ProductoCaja[];
  ivaBp: number;
  cuentas: CuentaBancaria[];
  /** El pedido que llegó por el enlace de WhatsApp, si vino uno. */
  pedidoWeb?: PedidoWeb | null;
}) {
  const pedido = usePedido();
  const [cobrando, setCobrando] = useState(false);
  const [verPedido, setVerPedido] = useState(false);
  // Una referencia por pedido: si se reintenta o se hace doble clic, no se cobra dos veces.
  const [pedidoRef, setPedidoRef] = useState(() => crypto.randomUUID());
  const [nota, setNota] = useState("");
  // Si el pedido vino de la web: cómo se entrega y para cuándo.
  const [envio, setEnvio] = useState<{
    entrega: Entrega;
    para: number | null;
    webId?: number;
    pago?: "tarjeta" | "transferencia";
  } | null>(null);
  const web = usePedidoWeb(pedidoWeb, productos, (lineas, p) => {
    pedido.cargar(lineas);
    setEnvio({
      entrega: p.entrega,
      para: p.para,
      webId: p.webId,
      pago: p.pago,
    });
    setNota(p.nota ?? "Pedido por WhatsApp");
    setPedidoRef(crypto.randomUUID());
  });

  const porId = new Map(productos.map((p) => [p.id, p]));
  const lineas = pedido.lineas.flatMap((l) => {
    const p = porId.get(l.productoId);
    return p
      ? [{ precioUnitarioCentavos: p.precioCentavos, cantidad: l.cantidad }]
      : [];
  });
  // Vista previa: al cobrar, el servidor recalcula con los precios y el IVA vigentes.
  const totales = calcularTotales(lineas, ivaBp);
  const unidades = contarUnidades(pedido.lineas);

  const resumen = (
    <section
      aria-labelledby="titulo-pedido"
      className="flex min-h-0 flex-1 flex-col"
    >
      <div className="flex items-center justify-between">
        <div>
          <h2 id="titulo-pedido" className="text-2xl">
            Pedido
          </h2>
          <p className="text-sm text-chocolate-600">
            {unidades === 0
              ? "Vacío"
              : `${unidades} ${unidades === 1 ? "producto" : "productos"}`}
          </p>
          {envio && unidades > 0 && (
            <p className="mt-1 inline-block rounded-full bg-amarillo px-2.5 py-0.5 text-xs font-semibold text-cacao">
              {ENTREGAS[envio.entrega]}
              {envio.para
                ? ` · para ${textoDePara(envio.para)}`
                : " · lo antes posible"}
            </p>
          )}
        </div>
        {unidades > 0 && (
          <button
            type="button"
            onClick={() => {
              pedido.vaciar();
              setNota("");
              setEnvio(null);
              setPedidoRef(crypto.randomUUID());
            }}
            className="text-sm font-semibold text-chocolate-600 underline-offset-4 hover:underline"
          >
            Vaciar
          </button>
        )}
      </div>
      {/* Solo la lista se desplaza: el total y el botón quedan siempre a la vista. */}
      <div className="-mx-1 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
        <ListaPedido
          productos={productos}
          lineas={pedido.lineas}
          alCambiar={pedido.cambiar}
          alQuitarGrupo={pedido.quitarGrupo}
          alNotaDeGrupo={pedido.notaDeGrupo}
        />
        {pedido.lineas.length > 0 && (
          <div className="border-t border-chocolate/10 py-3">
            <CampoNota
              valor={nota}
              etiqueta="Nota para todo el pedido"
              texto="+ Nota para todo el pedido"
              placeholder="Para llevar, es para la mesa del fondo…"
              alCambiar={setNota}
            />
          </div>
        )}
      </div>
      <dl className="shrink-0 space-y-1 border-t-2 border-dashed border-chocolate/15 pt-4 text-sm tabular-nums">
        <div className="flex justify-between">
          <dt>Subtotal</dt>
          <dd>{formatearDolares(totales.subtotalCentavos)}</dd>
        </div>
        <div className="flex justify-between">
          <dt>IVA {ivaBp / 100} %</dt>
          <dd>{formatearDolares(totales.ivaCentavos)}</dd>
        </div>
        <div className="flex items-baseline justify-between pt-2">
          <dt className="font-semibold">Total</dt>
          <dd className="font-titulo text-4xl">
            {formatearDolares(totales.totalCentavos)}
          </dd>
        </div>
      </dl>
      <button
        type="button"
        disabled={unidades === 0}
        onClick={() => setCobrando(true)}
        className="boton-principal mt-5 h-14 w-full shrink-0 text-lg"
      >
        {unidades === 0
          ? "Cobrar"
          : `Cobrar ${formatearDolares(totales.totalCentavos)}`}
      </button>
    </section>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_18rem] xl:grid-cols-[minmax(0,1fr)_22rem] lg:pb-0">
      <div className="min-w-0">
        {web.aviso && (
          <AvisoPedidoWeb aviso={web.aviso} alCerrar={web.cerrarAviso} />
        )}
        <CatalogoCaja
          productos={productos}
          lineas={pedido.lineas}
          alAgregar={pedido.agregar}
          alArmar={pedido.agregarHelado}
        />
      </div>
      {/*
        Un solo panel: en computador queda fijo a la derecha; en celular
        sube desde la barra de abajo cuando se toca.
      */}
      <div className="ticket-sombra max-lg:contents lg:sticky lg:top-6 lg:self-start">
        <aside
          aria-label="Pedido"
          className={`${verPedido ? "fixed inset-x-0 bottom-[4.5rem] z-20 flex max-h-[65dvh] flex-col border-t border-chocolate/10 bg-crema px-4 py-4 shadow-[0_-12px_30px_-20px_rgb(0_0_0/0.4)] animate-[aparecer_0.2s_var(--ease-suave)]" : "hidden"} lg:static lg:inset-auto lg:z-auto lg:max-h-[calc(100dvh-3rem)] lg:animate-none lg:bg-papel lg:p-6 lg:shadow-none lg:flex lg:flex-col ticket`}
        >
          {resumen}
        </aside>
      </div>

      {/* Celular: barra abajo que abre el pedido. */}
      <Flotante>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-chocolate/10 bg-crema p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <button
            type="button"
            onClick={() => setVerPedido((v) => !v)}
            aria-expanded={verPedido}
            className="flex h-12 w-full items-center justify-between rounded-full bg-chocolate px-5 font-semibold text-crema"
          >
            <span>
              {verPedido ? "Ocultar pedido" : "Ver pedido"} · {unidades}{" "}
              {unidades === 1 ? "producto" : "productos"}
            </span>
            <span className="tabular-nums">
              {formatearDolares(totales.totalCentavos)}
            </span>
          </button>
        </div>
      </Flotante>

      <Cobro
        // Por la web no se recibe efectivo.
        sinEfectivo={envio?.webId !== undefined}
        metodoInicial={envio?.pago}
        cuentas={cuentas}
        accion={cobrarVentaRapida}
        totalCentavos={totales.totalCentavos}
        pedidoRef={pedidoRef}
        campos={{
          lineas: JSON.stringify(
            pedido.lineas.map(
              ({ productoId, cantidad, nota: n, grupo, sin }) => ({
                productoId,
                cantidad,
                nota: n || null,
                grupo: grupo ?? null,
                sin: sin?.length ? sin : null,
              }),
            ),
          ),
          nota,
          entrega: envio?.entrega ?? "",
          para: envio?.para ? String(envio.para) : "",
          pedidoWeb: envio?.webId ? String(envio.webId) : "",
        }}
        abierto={cobrando}
        alCerrar={() => setCobrando(false)}
      />
    </div>
  );
}
