"use client";

import { useActionState, useState } from "react";
import { Cobro } from "@/components/caja/cobro";
import {
  CatalogoCaja,
  contarUnidades,
  ListaPedido,
  type ProductoCaja,
  usePedido,
} from "@/components/caja/pedido";
import { Flotante } from "@/components/ui/flotante";
import { Aviso, BotonGuardar } from "@/components/ui/formulario";
import type { CuentaBancaria } from "@/datos/cuentas-bancarias";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { avisarNuevaOrden } from "@/lib/canal-preparacion";
import { calcularTotales, formatearDolares, type Totales } from "@/lib/dinero";
import {
  cerrarCuentaAccion,
  cobrarMesaAccion,
  enviarRondaAccion,
  quitarDeCuentaAccion,
  quitarGrupoAccion,
} from "../../acciones";
import { CambiarMesa, type MesaDestino } from "./cambiar-mesa";

type Cuenta = {
  id: number;
  abiertoEn: Date;
  totales: Totales;
  rondas: {
    hora: Date;
    mesero: string;
    items: {
      id: number;
      nombre: string;
      cantidad: number;
      nota: string | null;
      grupo: string | null;
      precioUnitarioCentavos: number;
      /** Etiqueta de la promoción que se aplica hoy, si hay. */
      promocion?: string | null;
      sinTexto?: string;
    }[];
  }[];
};

const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/**
 * Cuenta de una mesa. Se arma una ronda con el catálogo, se envía a la
 * cuenta (la primera la abre) y al final se cobra todo junto.
 */
export function CuentaMesa({
  mesaId,
  cuenta,
  productos,
  ivaBp,
  otrasMesas,
  cuentasBancarias,
}: {
  cuentasBancarias: CuentaBancaria[];
  otrasMesas: MesaDestino[];
  mesaId: number;
  cuenta: Cuenta | null;
  productos: ProductoCaja[];
  ivaBp: number;
}) {
  const ronda = usePedido();
  const [verPanel, setVerPanel] = useState(false);
  const [cobrando, setCobrando] = useState(false);
  const [pedidoRef] = useState(() => crypto.randomUUID());
  const [estado, enviar] = useActionState(
    async (previo: EstadoAccion, datos: FormData) => {
      const r = await enviarRondaAccion(mesaId, previo, datos);
      if (r.ok) {
        ronda.vaciar();
        avisarNuevaOrden();
      }
      return r;
    },
    ESTADO_INICIAL,
  );

  const porId = new Map(productos.map((p) => [p.id, p]));
  const totalRonda = calcularTotales(
    ronda.lineas.flatMap((l) => {
      const p = porId.get(l.productoId);
      return p
        ? [{ precioUnitarioCentavos: p.precioCentavos, cantidad: l.cantidad }]
        : [];
    }),
    ivaBp,
  ).totalCentavos;
  const unidadesRonda = contarUnidades(ronda.lineas);
  const totalCuenta = cuenta?.totales.totalCentavos ?? 0;
  const productosCuenta =
    cuenta?.rondas.reduce((s, r) => s + r.items.length, 0) ?? 0;

  const panel = (
    <div className="space-y-6">
      {unidadesRonda > 0 && (
        <section aria-labelledby="titulo-ronda" className="space-y-2">
          <div className="flex items-center justify-between">
            <h3 id="titulo-ronda" className="text-xl">
              Ronda nueva
            </h3>
            <button
              type="button"
              onClick={ronda.vaciar}
              className="text-sm font-semibold text-chocolate-600 underline-offset-4 hover:underline"
            >
              Vaciar
            </button>
          </div>
          <ListaPedido
            productos={productos}
            lineas={ronda.lineas}
            alCambiar={ronda.cambiar}
            alQuitarGrupo={ronda.quitarGrupo}
            alNotaDeGrupo={ronda.notaDeGrupo}
          />
          <form action={enviar} className="space-y-3">
            <input
              type="hidden"
              name="lineas"
              value={JSON.stringify(ronda.lineas)}
            />
            <BotonGuardar enviando="Enviando…">
              Enviar a la cuenta · {formatearDolares(totalRonda)}
            </BotonGuardar>
          </form>
        </section>
      )}
      <Aviso estado={estado} />

      <section aria-labelledby="titulo-cuenta" className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h3 id="titulo-cuenta" className="text-xl">
            Cuenta
          </h3>
          {cuenta && <CambiarMesa pedidoId={cuenta.id} mesas={otrasMesas} />}
        </div>
        {!cuenta ? (
          <p className="text-sm text-chocolate-600">
            La mesa está libre. Toca productos y envía la primera ronda para
            abrir la cuenta.
          </p>
        ) : (
          <>
            {cuenta.rondas.length === 0 && (
              <p className="text-sm text-chocolate-600">
                La cuenta está vacía.
              </p>
            )}
            <ol className="space-y-4">
              {cuenta.rondas.map((r, i) => (
                <li key={r.hora.getTime()}>
                  <p className="text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
                    Ronda {i + 1} · {hora.format(r.hora)} · {r.mesero}
                  </p>
                  <ul className="mt-1 divide-y divide-chocolate/5">
                    {/* Un helado armado se muestra como una sola fila. */}
                    {[
                      ...new Set(
                        r.items.flatMap((it) => (it.grupo ? [it.grupo] : [])),
                      ),
                    ].map((g) => {
                      const partes = r.items.filter((it) => it.grupo === g);
                      const precio = partes.reduce(
                        (s, it) => s + it.precioUnitarioCentavos * it.cantidad,
                        0,
                      );
                      return (
                        <li
                          key={g}
                          className="flex items-center gap-3 py-2 text-sm"
                        >
                          <span className="w-6 font-semibold tabular-nums">
                            1×
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block">Helado armado</span>
                            <span className="block text-chocolate-600">
                              {partes
                                .map((it) =>
                                  it.cantidad > 1
                                    ? `${it.nombre} ×${it.cantidad}`
                                    : it.nombre,
                                )
                                .join(" · ")}
                            </span>
                            {partes.find((it) => it.nota)?.nota && (
                              <span className="block text-chocolate-600 italic">
                                {partes.find((it) => it.nota)?.nota}
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums">
                            {formatearDolares(precio)}
                          </span>
                          <form
                            action={quitarGrupoAccion.bind(null, cuenta.id, g)}
                          >
                            <button
                              type="submit"
                              aria-label="Quitar helado armado de la cuenta"
                              className="grid size-8 place-items-center rounded-full text-chocolate-600 hover:bg-fucsia-50 hover:text-fucsia-700"
                            >
                              ×
                            </button>
                          </form>
                        </li>
                      );
                    })}
                    {r.items
                      .filter((it) => !it.grupo)
                      .map((it) => (
                        <li
                          key={it.id}
                          className="flex items-center gap-3 py-2 text-sm"
                        >
                          <span className="w-6 font-semibold tabular-nums">
                            {it.cantidad}×
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block">
                              {it.nombre}
                              {it.promocion && (
                                <span className="ml-1.5 text-xs font-semibold text-fucsia-700">
                                  {it.promocion}
                                </span>
                              )}
                            </span>
                            {it.sinTexto && (
                              <span className="block font-semibold text-fucsia-700 first-letter:uppercase">
                                {it.sinTexto}
                              </span>
                            )}
                            {it.nota && (
                              <span className="block text-chocolate-600 italic">
                                {it.nota}
                              </span>
                            )}
                          </span>
                          <span className="tabular-nums">
                            {formatearDolares(
                              it.precioUnitarioCentavos * it.cantidad,
                            )}
                          </span>
                          <form action={quitarDeCuentaAccion.bind(null, it.id)}>
                            <button
                              type="submit"
                              aria-label={`Quitar ${it.nombre} de la cuenta`}
                              className="grid size-8 place-items-center rounded-full text-chocolate-600 hover:bg-fucsia-50 hover:text-fucsia-700"
                            >
                              ×
                            </button>
                          </form>
                        </li>
                      ))}
                  </ul>
                </li>
              ))}
            </ol>
            <dl className="space-y-1 border-t border-chocolate/10 pt-3 text-sm tabular-nums">
              <div className="flex justify-between">
                <dt>Subtotal</dt>
                <dd>{formatearDolares(cuenta.totales.subtotalCentavos)}</dd>
              </div>
              <div className="flex justify-between">
                <dt>IVA {cuenta.totales.ivaBp / 100} %</dt>
                <dd>{formatearDolares(cuenta.totales.ivaCentavos)}</dd>
              </div>
              <div className="flex justify-between pt-1 text-lg font-semibold">
                <dt>Total</dt>
                <dd>{formatearDolares(totalCuenta)}</dd>
              </div>
            </dl>
            {productosCuenta > 0 ? (
              <button
                type="button"
                onClick={() => setCobrando(true)}
                className="h-13 w-full rounded-full bg-chocolate px-8 text-lg font-semibold text-crema transition-transform active:scale-[0.98]"
              >
                Cobrar cuenta
              </button>
            ) : (
              <form action={cerrarCuentaAccion.bind(null, cuenta.id)}>
                <button
                  type="submit"
                  className="h-12 w-full rounded-full border border-chocolate/20 font-semibold hover:border-chocolate"
                >
                  Liberar la mesa
                </button>
              </form>
            )}
          </>
        )}
      </section>
    </div>
  );

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 pb-24 lg:grid-cols-[minmax(0,1fr)_24rem] lg:pb-0">
      <CatalogoCaja
        productos={productos}
        lineas={ronda.lineas}
        alAgregar={ronda.agregar}
        alArmar={ronda.agregarHelado}
      />

      {/*
        Un solo panel: en computador queda fijo a la derecha; en celular
        sube desde la barra de abajo cuando se toca.
      */}
      <aside
        aria-label="Ronda y cuenta"
        className={`${verPanel ? "fixed inset-x-0 bottom-[4.5rem] z-20 max-h-[65dvh] overflow-y-auto border-t border-chocolate/10 bg-crema px-4 py-4 shadow-[0_-12px_30px_-20px_rgb(0_0_0/0.4)] animate-[aparecer_0.2s_var(--ease-suave)]" : "hidden"} lg:sticky lg:inset-auto lg:top-6 lg:z-auto lg:max-h-[calc(100dvh-3rem)] lg:animate-none lg:rounded-3xl lg:border lg:border-chocolate/10 lg:bg-papel lg:p-5 lg:shadow-none lg:block lg:overflow-y-auto`}
      >
        {panel}
      </aside>

      <Flotante>
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-chocolate/10 bg-crema p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:hidden">
          <button
            type="button"
            onClick={() => setVerPanel((v) => !v)}
            aria-expanded={verPanel}
            className="flex h-12 w-full items-center justify-between rounded-full bg-chocolate px-5 font-semibold text-crema"
          >
            <span>
              {verPanel
                ? "Ocultar"
                : unidadesRonda > 0
                  ? `Ver ronda · ${unidadesRonda} ${unidadesRonda === 1 ? "producto" : "productos"}`
                  : "Ver cuenta"}
            </span>
            <span className="tabular-nums">
              {formatearDolares(unidadesRonda > 0 ? totalRonda : totalCuenta)}
            </span>
          </button>
        </div>
      </Flotante>

      {cuenta && (
        <Cobro
          cuentas={cuentasBancarias}
          accion={cobrarMesaAccion.bind(null, cuenta.id)}
          cuentaMesa={cuenta.id}
          totalCentavos={totalCuenta}
          pedidoRef={pedidoRef}
          abierto={cobrando}
          alCerrar={() => setCobrando(false)}
        />
      )}
    </div>
  );
}
