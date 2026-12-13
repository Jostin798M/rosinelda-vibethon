import Link from "next/link";
import { BarraDePartes } from "@/components/graficos/partes";
import { puestoDe } from "@/datos/cajas";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { listarMesas } from "@/datos/mesas";
import { reglasActivas } from "@/datos/promociones";
import { masVendidos, rangoDePeriodo, totalesDeVentas } from "@/datos/resumen";
import { descuentosDe } from "@/datos/revision";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { estadoDePromocion } from "@/lib/promociones";
import { Bloque, Cifra, COLOR_PAGO, FORMA_PAGO } from "./piezas";

const fecha = new Intl.DateTimeFormat("es-EC", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "America/Guayaquil",
});
const hora = new Intl.DateTimeFormat("es-EC", {
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Guayaquil",
});

/**
 * Inicio para caja. Solo lo de esta persona (sus ventas, filtradas por
 * su id en el servidor) y lo que sirve para atender: qué está agotado,
 * qué se pide más (sin cifras), mesas abiertas y promociones de hoy.
 * Nada de totales del local, de otros cajeros ni stock de bodega.
 */
export async function PanelCajero({ usuarioId }: { usuarioId: string }) {
  const hoy = rangoDePeriodo("hoy").actual;
  const mes = rangoDePeriodo("mes").actual;
  const [puesto, mias, top, productos, mesas, promos, descuentos] =
    await Promise.all([
      puestoDe(db, usuarioId),
      totalesDeVentas(db, hoy, usuarioId),
      masVendidos(db, hoy, { limite: 5 }),
      disponibilidadDeProductos(db),
      listarMesas(db),
      reglasActivas(db),
      descuentosDe(db, usuarioId, mes),
    ]);
  const agotados = productos.filter((p) => p.estado === "agotado");
  const pocos = productos.filter((p) => p.estado === "pocas");
  const abiertas = mesas.filter((m) => m.cuenta);
  const ahora = new Date();
  const vigentes = promos.filter(
    (p) => estadoDePromocion(p, ahora) === "vigente",
  );

  // Pocas líneas por tarjeta: así las de una fila miden lo mismo.
  const noOfrecer = [
    ...agotados.map((p) => ({ ...p, agotado: true })),
    ...pocos.map((p) => ({ ...p, agotado: false })),
  ];
  const MAXIMO = 6;

  return (
    <div className="space-y-5">
      <div className="entrada flex flex-col gap-4 rounded-3xl bg-cacao p-6 text-leche [--paso:3] sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm text-leche/70">
            {puesto ? "Estás en" : "Todavía no estás en una caja"}
          </p>
          <p className="font-titulo text-3xl">
            {puesto ? puesto.caja : "Elige tu caja para empezar"}
          </p>
          {puesto && (
            <p className="text-sm text-leche/70">
              Abierta desde las {hora.format(puesto.abiertoEn)}
            </p>
          )}
        </div>
        <Link
          href="/panel/caja"
          className="inline-flex h-14 items-center justify-center rounded-full bg-fucsia-700 px-8 text-lg font-semibold text-white transition-transform active:scale-[0.98]"
        >
          Ir a la caja
        </Link>
      </div>

      <dl className="entrada grid gap-5 [--paso:4] sm:grid-cols-3">
        <Cifra
          nombre="Cobraste hoy"
          valor={formatearDolares(mias.totalCentavos)}
          contexto={mias.ventas === 1 ? "1 venta" : `${mias.ventas} ventas`}
        />
        <Cifra
          nombre="Venta promedio"
          valor={formatearDolares(mias.ticketPromedioCentavos)}
          contexto="Por cliente, hoy"
        />
        <Cifra
          nombre="Anulaste hoy"
          valor={String(mias.anuladas.ventas)}
          contexto={
            mias.anuladas.ventas > 0
              ? formatearDolares(mias.anuladas.totalCentavos)
              : "Ninguna"
          }
        />
      </dl>

      <div className="entrada grid gap-5 [--paso:5] md:grid-cols-2 xl:grid-cols-3">
        <Bloque titulo="Cómo te pagaron hoy" ayuda="Solo tus ventas.">
          <BarraDePartes
            titulo="Cómo te pagaron hoy"
            partes={mias.porMetodo.map((m) => ({
              nombre: FORMA_PAGO[m.metodo],
              valor: m.totalCentavos,
              texto: formatearDolares(m.totalCentavos),
              detalle: m.ventas === 1 ? "1 venta" : `${m.ventas} ventas`,
              color: COLOR_PAGO[m.metodo],
            }))}
          />
        </Bloque>
        <Bloque
          titulo="Lo que más se pide hoy"
          ayuda="Para recomendar si el cliente duda."
        >
          {top.length === 0 ? (
            <p className="text-sm text-chocolate-600">
              Todavía no hay ventas hoy.
            </p>
          ) : (
            <ol className="space-y-2.5">
              {top.map((p, i) => (
                <li
                  key={p.productoId}
                  className="flex items-center gap-3 text-sm"
                >
                  <span
                    aria-hidden="true"
                    className="grid size-7 shrink-0 place-items-center rounded-full bg-fucsia-50 font-titulo text-fucsia-700"
                  >
                    {i + 1}
                  </span>
                  <span className="font-semibold">{p.nombre}</span>
                </li>
              ))}
            </ol>
          )}
        </Bloque>
        <Bloque
          titulo="No ofrecer"
          ayuda="Agotados o con muy poco. Desde la caja puedes pedir que se repongan."
        >
          {noOfrecer.length === 0 ? (
            <p className="text-sm text-chocolate-600">Hay de todo.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {noOfrecer.slice(0, MAXIMO).map((p) => (
                <li
                  key={p.id}
                  className="flex items-center justify-between gap-2"
                >
                  <span className="truncate">{p.nombre}</span>
                  {p.agotado ? (
                    <span className="shrink-0 rounded-full bg-rojo/15 px-2 py-0.5 text-xs font-semibold text-rojo-texto">
                      Agotado
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-amarillo/30 px-2 py-0.5 text-xs font-semibold">
                      Quedan {p.porciones}
                    </span>
                  )}
                </li>
              ))}
              {noOfrecer.length > MAXIMO && (
                <li className="text-chocolate-600">
                  y {noOfrecer.length - MAXIMO} más
                </li>
              )}
            </ul>
          )}
        </Bloque>
        <Bloque
          titulo="Mesas abiertas"
          accion={
            puesto
              ? { href: "/panel/caja/mesas", texto: "Ir a mesas" }
              : { href: "/panel/caja", texto: "Abrir mi caja" }
          }
        >
          {abiertas.length === 0 ? (
            <p className="text-sm text-chocolate-600">
              Ninguna mesa con cuenta abierta.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {abiertas.map((m) => (
                <li key={m.id} className="flex justify-between gap-2">
                  <span className="font-semibold">{m.nombre}</span>
                  <span className="text-chocolate-600">
                    desde las {m.cuenta ? hora.format(m.cuenta.abiertoEn) : ""}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Bloque>
        <Bloque titulo="Promociones de hoy" ayuda="La caja las aplica sola.">
          {vigentes.length === 0 ? (
            <p className="text-sm text-chocolate-600">
              Hoy no hay promociones.
            </p>
          ) : (
            <ul className="space-y-2 text-sm">
              {vigentes.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  {p.etiqueta && (
                    <span className="rounded-full bg-fucsia-700 px-2 py-0.5 text-xs font-semibold text-white">
                      {p.etiqueta}
                    </span>
                  )}
                  <span className="font-semibold">{p.titulo}</span>
                </li>
              ))}
            </ul>
          )}
        </Bloque>
        <Bloque
          titulo="Descuentos por faltantes"
          ayuda="Este mes, lo que administración decidió descontarte por faltantes."
        >
          {descuentos.filas.length === 0 ? (
            <p className="text-sm text-chocolate-600">Ninguno este mes.</p>
          ) : (
            <>
              <ul className="divide-y divide-chocolate/10 text-sm">
                {descuentos.filas.slice(0, 4).map((d) => (
                  <li
                    key={d.turnoId}
                    className="flex justify-between gap-3 py-2"
                  >
                    <span>
                      {d.caja}
                      <span className="text-chocolate-600">
                        {" "}
                        · {d.cerradoEn ? fecha.format(d.cerradoEn) : ""}
                      </span>
                    </span>
                    <span className="font-semibold tabular-nums">
                      {formatearDolares(d.montoCentavos)}
                    </span>
                  </li>
                ))}
              </ul>
              <p className="mt-3 flex justify-between border-t border-chocolate/15 pt-3 font-semibold">
                <span>Se descuenta de tu sueldo</span>
                <span className="tabular-nums">
                  {formatearDolares(descuentos.totalCentavos)}
                </span>
              </p>
            </>
          )}
        </Bloque>
      </div>
    </div>
  );
}
