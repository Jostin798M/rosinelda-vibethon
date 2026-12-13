"use client";

import dynamic from "next/dynamic";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  useTransition,
} from "react";
import { renderSVG } from "uqr";
import {
  cotizarPedidoSitio,
  enviarPedidoSitio,
} from "@/app/(sitio)/pedido/acciones";
import { CuentasParaTransferir } from "@/components/caja/cuentas-para-transferir";
import { CampoImagen } from "@/components/ui/campo-imagen";
import { formatearDolares } from "@/lib/dinero";
import {
  NOMBRE_RESULTADO,
  RESULTADOS_DATAFONO,
  type ResultadoDatafono,
} from "@/lib/pago-simulado";
import { ENTREGAS, type Entrega, rutaDePedido } from "@/lib/pedido-web";
import { CuandoPedido } from "./cuando-pedido";

// El mapa (Leaflet) solo se descarga si eligen domicilio.
const SelectorMapa = dynamic(
  () => import("@/components/ui/selector-mapa").then((m) => m.SelectorMapa),
  {
    ssr: false,
    loading: () => <div className="h-56 rounded-2xl bg-papel" />,
  },
);

/**
 * «Arma tu pedido»: mientras se arma, vive solo en este navegador
 * (localStorage). Se envía de dos formas:
 * - desde el sitio: se guarda en la base (`pedido_web`), llega a la
 *   bandeja de la caja y el cliente lo sigue con un enlace;
 * - por WhatsApp: se abre el chat con el detalle escrito y un enlace para
 *   la caja; no se guarda nada hasta que la caja lo cobra.
 * En ninguno de los dos se cobra aquí ni se toca el stock.
 */

export type ItemPedido = {
  id: number;
  nombre: string;
  precioCentavos: number;
  cantidad: number;
  /** Ingredientes que se pueden quitar (si tiene más de uno). */
  receta?: { id: number; nombre: string }[];
  /** Los que el cliente no quiere (ids de insumo). */
  sin?: number[];
};

const CLAVE = "rosinelda-pedido";
const VACIO: ItemPedido[] = [];
let cache: ItemPedido[] | null = null;
const oyentes = new Set<() => void>();

function leer(): ItemPedido[] {
  if (cache) return cache;
  try {
    const crudo = JSON.parse(localStorage.getItem(CLAVE) ?? "[]");
    cache = Array.isArray(crudo)
      ? crudo.filter(
          (x): x is ItemPedido =>
            Number.isInteger(x?.id) &&
            typeof x?.nombre === "string" &&
            Number.isInteger(x?.precioCentavos) &&
            Number.isInteger(x?.cantidad) &&
            x.cantidad > 0,
        )
      : VACIO;
  } catch {
    cache = VACIO;
  }
  return cache;
}

function guardar(items: ItemPedido[]) {
  cache = items;
  try {
    localStorage.setItem(CLAVE, JSON.stringify(items));
  } catch {}
  for (const o of oyentes) o();
}

function suscribir(o: () => void) {
  oyentes.add(o);
  // Otra pestaña cambió el pedido
  const alCambiar = (e: StorageEvent) => {
    if (e.key === CLAVE) {
      cache = null;
      o();
    }
  };
  addEventListener("storage", alCambiar);
  return () => {
    oyentes.delete(o);
    removeEventListener("storage", alCambiar);
  };
}

export function usePedido() {
  return useSyncExternalStore(suscribir, leer, () => VACIO);
}

type ProductoPedido = {
  id: number;
  nombre: string;
  precioCentavos: number;
  receta?: { id: number; nombre: string }[];
};

export function cambiarCantidad(p: ProductoPedido, delta: number) {
  const items = leer();
  const actual = items.find((x) => x.id === p.id);
  const cantidad = Math.max(0, Math.min(20, (actual?.cantidad ?? 0) + delta));
  const resto = items.filter((x) => x.id !== p.id);
  guardar(
    cantidad === 0
      ? resto
      : actual
        ? items.map((x) =>
            x.id === p.id
              ? { ...x, cantidad, precioCentavos: p.precioCentavos }
              : x,
          )
        : [
            ...items,
            {
              id: p.id,
              nombre: p.nombre,
              precioCentavos: p.precioCentavos,
              ...(p.receta && p.receta.length > 1 ? { receta: p.receta } : {}),
              cantidad,
            },
          ],
  );
}

/** Lo que el cliente no quiere de un producto («sin barquillos»). */
function cambiarSin(id: number, sin: number[]) {
  guardar(leer().map((x) => (x.id === id ? { ...x, sin } : x)));
}

/** «sin barquillos y crema» o vacío. */
function textoSin(x: ItemPedido) {
  const nombres = (x.receta ?? [])
    .filter((r) => x.sin?.includes(r.id))
    .map((r) => r.nombre.toLowerCase());
  if (nombres.length === 0) return "";
  return `sin ${nombres.length > 1 ? `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}` : nombres[0]}`;
}

/** Las líneas para la caja: producto, cantidad y lo que no quiere. */
const lineasDe = (items: ItemPedido[]) =>
  items.map((x) => ({
    productoId: x.id,
    cantidad: x.cantidad,
    ...(x.sin?.length ? { sin: x.sin } : {}),
  }));

const totalDe = (items: ItemPedido[]) =>
  items.reduce((s, x) => s + x.precioCentavos * x.cantidad, 0);

export type DatosEntrega = {
  entrega: Entrega;
  nombre: string;
  direccion: string;
  referencia: string;
  ubicacion: string;
  cuando: string;
  nota: string;
  pago: Pago;
};

/** Por la web no se recibe efectivo: tarjeta o transferencia. */
type Pago = "tarjeta" | "transferencia";
const PAGOS: Record<Pago, string> = {
  tarjeta: "Tarjeta",
  transferencia: "Transferencia",
};

/** El texto que se envía por WhatsApp, con el enlace para la caja al final. */
export function mensajeDePedido(
  items: ItemPedido[],
  d: DatosEntrega,
  enlaceCaja: string,
) {
  const lineas = items.map(
    (x) =>
      `• ${x.cantidad} × ${x.nombre} (${formatearDolares(x.precioCentavos)} c/u)${textoSin(x) ? `, ${textoSin(x)}` : ""}`,
  );
  const partes = [
    `Hola, Rosinelda. Quisiera pedir:\n${lineas.join("\n")}`,
    `Total según la carta: ${formatearDolares(totalDe(items))} más IVA`,
    [
      `Entrega: ${ENTREGAS[d.entrega]}`,
      d.cuando && `Para: ${d.cuando}`,
      `Pago: ${PAGOS[d.pago].toLowerCase()}`,
      d.nombre.trim() && `A nombre de: ${d.nombre.trim()}`,
      d.entrega === "domicilio" &&
        d.direccion.trim() &&
        `Dirección: ${d.direccion.trim()}`,
      d.entrega === "domicilio" &&
        d.referencia.trim() &&
        `Referencia: ${d.referencia.trim()}`,
      d.entrega === "domicilio" && d.ubicacion && `Ubicación: ${d.ubicacion}`,
      d.nota.trim() && `Nota: ${d.nota.trim()}`,
    ]
      .filter(Boolean)
      .join("\n"),
    "¿Me confirman si está disponible?",
    `Para la caja: ${enlaceCaja}`,
  ];
  return partes.join("\n\n");
}

/** Dentro de la ficha: agregar el producto o cambiar cuántos van. */
export function AgregarAlPedido({ p }: { p: ProductoPedido }) {
  const items = usePedido();
  const n = items.find((x) => x.id === p.id)?.cantidad ?? 0;
  if (n === 0)
    return (
      <button
        type="button"
        onClick={() => cambiarCantidad(p, 1)}
        className="mt-6 flex w-full items-center justify-center gap-2 rounded-full bg-cacao px-5 py-3.5 font-bold text-leche transition-transform active:scale-[0.98]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
        >
          <path d="M10 4v12M4 10h12" />
        </svg>
        Agregar a mi pedido
      </button>
    );
  return (
    <div className="mt-6 flex items-center justify-between gap-3 rounded-full bg-white/80 py-1.5 pr-1.5 pl-5">
      <p className="font-semibold">
        En tu pedido: <span className="tabular-nums">{n}</span>
      </p>
      <Contador
        nombre={p.nombre}
        n={n}
        menos={() => cambiarCantidad(p, -1)}
        mas={() => cambiarCantidad(p, 1)}
      />
    </div>
  );
}

function Contador({
  nombre,
  n,
  menos,
  mas,
}: {
  nombre: string;
  n: number;
  menos: () => void;
  mas: () => void;
}) {
  const boton =
    "grid size-10 place-items-center rounded-full bg-cacao text-leche text-xl font-bold leading-none transition-transform active:scale-90 disabled:opacity-40";
  return (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={menos}
        aria-label={`Quitar un ${nombre}`}
        className={boton}
      >
        −
      </button>
      <span className="w-6 text-center font-bold tabular-nums">{n}</span>
      <button
        type="button"
        onClick={mas}
        disabled={n >= 20}
        aria-label={`Agregar otro ${nombre}`}
        className={boton}
      >
        +
      </button>
    </div>
  );
}

/**
 * El botón flotante «Mi pedido» (abajo a la izquierda, lejos del botón
 * Arriba) y la hoja con el detalle para enviarlo por WhatsApp.
 */
export function MiPedido({
  whatsapp,
  horario,
  ciudad,
}: {
  whatsapp: string | null;
  horario: string | null;
  ciudad: string | null;
}) {
  const items = usePedido();
  const hoja = useRef<HTMLDialogElement>(null);
  const [entrega, setEntrega] = useState<Entrega>("retiro");
  const [pago, setPago] = useState<Pago>("tarjeta");
  // Datáfono simulado: quien prueba elige qué «responde» el banco.
  const [resultado, setResultado] = useState<ResultadoDatafono>("aprobada");
  // El total exacto (con IVA y promociones) y las cuentas, desde la base.
  const [cotizacion, setCotizacion] = useState<Awaited<
    ReturnType<typeof cotizarPedidoSitio>
  > | null>(null);
  const firma = JSON.stringify(lineasDe(items));
  useEffect(() => {
    let vigente = true;
    const lineas = JSON.parse(firma);
    if (lineas.length === 0) return;
    cotizarPedidoSitio(lineas)
      .then((c) => vigente && setCotizacion(c))
      .catch(() => vigente && setCotizacion(null));
    return () => {
      vigente = false;
    };
  }, [firma]);
  const [faltaHora, setFaltaHora] = useState(false);
  const [direccion, setDireccion] = useState("");
  const [buscandoCalle, setBuscandoCalle] = useState(false);
  // Al poner o mover el pin, se escriben las calles de ese punto.
  const alMoverPin = async (p: { lat: number; lng: number }) => {
    setBuscandoCalle(true);
    const calle = await calleDe(p).catch(() => null);
    setBuscandoCalle(false);
    if (calle) setDireccion(calle);
  };
  const [enviado, setEnviado] = useState<{
    enlace: string;
    entrega: Entrega;
    /** Enviado desde el sitio: el enlace para seguirlo. */
    seguimiento?: string;
    /** Cómo pagó (si fue desde el sitio). */
    pago?: Pago;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, iniciar] = useTransition();
  const cuantos = items.reduce((s, x) => s + x.cantidad, 0);
  const numero = (whatsapp ?? "").replace(/\D/g, "");

  const enviar = (form: FormData) => {
    const texto = (k: string) => String(form.get(k) ?? "").slice(0, 200);
    if (!texto("cuando")) return setFaltaHora(true);
    setFaltaHora(false);
    setError(null);
    const lat = texto("latitud");
    const lng = texto("longitud");
    if (form.get("via") === "web") {
      if (texto("nombre").trim().length < 2)
        return setError("Escribe tu nombre para saber a quién entregarlo.");
      if (texto("telefono").replace(/\D/g, "").length < 7)
        return setError("Escribe tu teléfono, así el local puede llamarte.");
      const foto = form.get("comprobante");
      const comprobante = foto instanceof File && foto.size > 0 ? foto : null;
      if (pago === "transferencia" && !comprobante)
        return setError("Adjunta la foto del comprobante de la transferencia.");
      iniciar(async () => {
        const datos = new FormData();
        datos.set(
          "datos",
          JSON.stringify({
            lineas: lineasDe(items),
            entrega,
            metodoPago: pago,
            para: texto("para"),
            nombre: texto("nombre"),
            telefono: texto("telefono"),
            direccion: texto("direccion"),
            referencia: texto("referencia"),
            ubicacion:
              lat && lng ? `https://maps.google.com/?q=${lat},${lng}` : "",
            nota: texto("nota"),
          }),
        );
        datos.set("resultado", resultado);
        if (comprobante) datos.set("comprobante", comprobante);
        const r = await enviarPedidoSitio(datos).catch(() => ({
          ok: false as const,
          mensaje: "No se pudo enviar. Revisa tu conexión e intenta otra vez.",
        }));
        if (!r.ok) return setError(r.mensaje);
        // Ya está en la caja: el carrito se vacía ahora mismo, aunque el
        // cliente se vaya a su seguimiento sin cerrar esta ventana.
        guardar([]);
        setEnviado({
          enlace: `${location.origin}/pedido/${r.clave}`,
          entrega,
          seguimiento: `/pedido/${r.clave}`,
          pago,
        });
      });
      return;
    }
    const enlace =
      location.origin + rutaDePedido(lineasDe(items), entrega, texto("para"));
    const mensaje = mensajeDePedido(
      items,
      {
        entrega,
        nombre: texto("nombre"),
        direccion: texto("direccion"),
        referencia: texto("referencia"),
        ubicacion: lat && lng ? `https://maps.google.com/?q=${lat},${lng}` : "",
        cuando: texto("cuando"),
        nota: texto("nota"),
        pago,
      },
      enlace,
    );
    // Ya salió hacia WhatsApp: el carrito no se queda con lo enviado.
    guardar([]);
    setEnviado({ enlace, entrega });
    window.open(
      `https://wa.me/${numero}?text=${encodeURIComponent(mensaje)}`,
      "_blank",
      "noopener",
    );
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setEnviado(null);
          hoja.current?.showModal();
        }}
        aria-haspopup="dialog"
        className={`fixed bottom-5 left-4 z-50 flex items-center gap-2.5 rounded-full bg-cacao py-2 pr-5 pl-2 font-bold text-leche shadow-[0_14px_30px_-12px_rgb(0_0_0/0.6)] transition-[opacity,translate] duration-300 sm:bottom-6 sm:left-6 ${cuantos ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0"}`}
        tabIndex={cuantos ? 0 : -1}
      >
        <span className="grid size-10 place-items-center rounded-full bg-fucsia-700">
          <svg
            viewBox="0 0 24 24"
            className="size-5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M3 4h2l2.4 11.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2" />
            <circle cx="9.5" cy="20" r="1.3" />
            <circle cx="17" cy="20" r="1.3" />
          </svg>
        </span>
        <span>
          <span className="sr-only">
            {cuantos} {cuantos === 1 ? "producto en" : "productos en"}{" "}
          </span>
          Mi pedido
          <span className="ml-2 font-normal text-leche/80 tabular-nums">
            {formatearDolares(totalDe(items))}
          </span>
        </span>
      </button>

      {/* biome-ignore lint/a11y/useKeyWithClickEvents: tocar fuera cierra; con teclado cierra Escape (diálogo nativo) */}
      <dialog
        ref={hoja}
        aria-labelledby="titulo-mi-pedido"
        // Ya enviado: al cerrar de cualquier forma (X, Escape, tocar fuera
        // o «Listo») el pedido se vacía, para no reenviarlo por error.
        onClose={() => {
          if (!enviado) return;
          guardar([]);
          setEnviado(null);
        }}
        onClick={(e) => {
          if (e.target === e.currentTarget) hoja.current?.close();
        }}
        className="ficha m-auto max-h-[calc(100dvh-1.5rem)] w-[min(30rem,calc(100vw-1.5rem))] overflow-clip rounded-[2rem] bg-crema p-0 text-chocolate shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] backdrop:bg-cacao/55 backdrop:backdrop-blur-sm"
      >
        <div className="max-h-[calc(100dvh-1.5rem)] overflow-y-auto overscroll-contain p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2
                id="titulo-mi-pedido"
                className="text-4xl leading-none font-black"
              >
                Mi pedido
              </h2>
              <p className="mt-2 text-chocolate-700">
                Págalo aquí con tarjeta o transferencia y síguelo en línea, o
                envíalo por WhatsApp.
              </p>
            </div>
            <button
              type="button"
              onClick={() => hoja.current?.close()}
              aria-label="Cerrar"
              className="grid size-11 shrink-0 place-items-center rounded-full bg-papel shadow-md"
            >
              <svg aria-hidden="true" viewBox="0 0 20 20" className="size-4">
                <path
                  d="M4 4l12 12M16 4L4 16"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </button>
          </div>

          {enviado ? (
            <Enviado {...enviado} alTerminar={() => hoja.current?.close()} />
          ) : items.length === 0 ? (
            <p className="mt-6 rounded-2xl bg-papel px-4 py-3">
              Aún no hay nada. Abre un producto de la carta y toca «Agregar a mi
              pedido».
            </p>
          ) : (
            <>
              <ul className="mt-6 divide-y divide-chocolate/10 rounded-2xl bg-papel px-4">
                {items.map((x) => (
                  <li
                    key={x.id}
                    className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="leading-tight font-semibold">{x.nombre}</p>
                      <p className="text-sm text-chocolate-600 tabular-nums">
                        {formatearDolares(x.precioCentavos * x.cantidad)}
                        {textoSin(x) && (
                          <span className="font-semibold text-fucsia-700">
                            {" · "}
                            {textoSin(x)}
                          </span>
                        )}
                      </p>
                    </div>
                    <Contador
                      nombre={x.nombre}
                      n={x.cantidad}
                      menos={() => cambiarCantidad(x, -1)}
                      mas={() => cambiarCantidad(x, 1)}
                    />
                    {/* Abajo, a todo el ancho: en el celular no cabe junto al contador. */}
                    {x.receta && x.receta.length > 1 && (
                      <div className="basis-full">
                        <QuitarIngredientes item={x} />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <p className="mt-4 flex items-baseline justify-between px-1">
                <span className="font-semibold">
                  {cotizacion ? "Total a pagar" : "Total según la carta"}
                  <span className="block text-sm font-normal text-chocolate-600">
                    {cotizacion
                      ? `IVA incluido (${formatearDolares(cotizacion.ivaCentavos)})`
                      : "más IVA"}
                  </span>
                </span>
                <span className="font-titulo text-3xl font-black tabular-nums">
                  {formatearDolares(
                    cotizacion?.totalCentavos ?? totalDe(items),
                  )}
                </span>
              </p>
              <form
                // Sin «action»: React vaciaría el formulario tras cada envío y,
                // si el banco rechaza la tarjeta, el cliente perdería sus datos.
                onSubmit={(e) => {
                  e.preventDefault();
                  const boton = (e.nativeEvent as SubmitEvent).submitter;
                  enviar(new FormData(e.currentTarget, boton));
                }}
                className="mt-5 space-y-4 px-1"
              >
                <fieldset>
                  <legend className="font-semibold">Entrega</legend>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(Object.keys(ENTREGAS) as Entrega[]).map((e) => (
                      <label
                        key={e}
                        className="flex cursor-pointer items-center justify-center rounded-2xl border-2 border-chocolate/15 bg-papel px-3 py-2.5 text-center font-semibold has-checked:border-fucsia-700 has-checked:bg-fucsia-700 has-checked:text-white"
                      >
                        <input
                          type="radio"
                          name="entrega"
                          value={e}
                          checked={entrega === e}
                          onChange={() => setEntrega(e)}
                          className="sr-only"
                        />
                        {ENTREGAS[e]}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <CuandoPedido horario={horario} entrega={entrega} />
                {faltaHora && (
                  <p className="-mt-2 font-semibold text-fucsia-700">
                    Falta elegir la hora.
                  </p>
                )}
                <Campo
                  nombre="nombre"
                  etiqueta="Tu nombre"
                  autocompletar="name"
                />
                <Campo
                  nombre="telefono"
                  etiqueta="Teléfono"
                  tipo="tel"
                  autocompletar="tel"
                  placeholder="099 123 4567"
                />
                {entrega === "domicilio" && (
                  <>
                    <div>
                      <p className="font-semibold">¿Dónde lo entregamos?</p>
                      <SelectorMapa
                        ciudad={ciudad || "Ibarra"}
                        alCambiar={alMoverPin}
                        className="mt-1.5"
                        alto="h-56"
                        textos={{
                          buscar: "Buscar tu dirección en el mapa",
                          sinPunto:
                            "Toca el mapa donde quieres recibirlo o busca tu dirección.",
                        }}
                      />
                    </div>
                    <Campo
                      nombre="direccion"
                      etiqueta={
                        buscandoCalle ? "Dirección (buscando…)" : "Dirección"
                      }
                      placeholder="Pon el pin en el mapa o escríbela"
                      valor={direccion}
                      alCambiar={setDireccion}
                      requerido
                    />
                    <Campo
                      nombre="referencia"
                      etiqueta="Referencia (opcional)"
                      placeholder="Casa esquinera, portón verde"
                    />
                    <p className="text-sm text-chocolate-700">
                      El local te confirma si llega a tu zona y el costo del
                      envío.
                    </p>
                  </>
                )}
                <Campo
                  nombre="nota"
                  etiqueta="Nota (opcional)"
                  placeholder={
                    entrega === "retiro"
                      ? "Por ejemplo: paso a las 5"
                      : "Por ejemplo: sin cebolla, timbre dañado"
                  }
                />
                <fieldset>
                  <legend className="font-semibold">¿Cómo pagas?</legend>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {(Object.keys(PAGOS) as Pago[]).map((x) => (
                      <label
                        key={x}
                        className="flex cursor-pointer items-center justify-center rounded-2xl border-2 border-chocolate/15 bg-papel px-3 py-2.5 text-center font-semibold has-checked:border-fucsia-700 has-checked:bg-fucsia-700 has-checked:text-white"
                      >
                        <input
                          type="radio"
                          name="pago"
                          value={x}
                          checked={pago === x}
                          onChange={() => setPago(x)}
                          className="sr-only"
                        />
                        {PAGOS[x]}
                      </label>
                    ))}
                  </div>
                  <p className="mt-1.5 text-sm text-chocolate-600">
                    Pagas ahora, desde aquí. Por la web no recibimos efectivo.
                  </p>
                </fieldset>
                {pago === "tarjeta" ? (
                  <fieldset className="rounded-2xl bg-papel p-4">
                    <legend className="sr-only">Pago con tarjeta</legend>
                    <p className="text-sm text-chocolate-700">
                      Datáfono de demostración: no te pedimos ni guardamos
                      ningún dato de la tarjeta.
                    </p>
                    <p className="mt-3 text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
                      Respuesta del banco (simulada)
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {RESULTADOS_DATAFONO.map((r) => (
                        <button
                          key={r}
                          type="button"
                          aria-pressed={resultado === r}
                          onClick={() => setResultado(r)}
                          className="h-9 rounded-full border border-chocolate/20 px-3 text-sm font-semibold text-chocolate-600 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema"
                        >
                          {NOMBRE_RESULTADO[r]}
                        </button>
                      ))}
                    </div>
                  </fieldset>
                ) : (
                  <div className="space-y-3">
                    <p className="text-sm text-chocolate-700">
                      Transfiere{" "}
                      <strong>
                        {formatearDolares(
                          cotizacion?.totalCentavos ?? totalDe(items),
                        )}
                      </strong>{" "}
                      a una de estas cuentas y sube la foto o captura del
                      comprobante. El local la revisa y te avisa.
                    </p>
                    <CuentasParaTransferir
                      cuentas={cotizacion?.cuentas ?? []}
                    />
                    <CampoImagen
                      actual={null}
                      nombre="comprobante"
                      etiqueta="Comprobante de la transferencia"
                      ayuda="Solo imágenes: JPG, PNG o WebP."
                    />
                  </div>
                )}
                {error && (
                  <p role="alert" className="font-semibold text-rojo-texto">
                    {error}
                  </p>
                )}
                <div className="space-y-2.5">
                  <button
                    type="submit"
                    name="via"
                    value="web"
                    disabled={enviando}
                    className="flex w-full items-center justify-center rounded-full bg-fucsia-700 px-5 py-3.5 text-lg font-bold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
                  >
                    {enviando
                      ? "Enviando…"
                      : pago === "tarjeta"
                        ? `Pagar ${formatearDolares(cotizacion?.totalCentavos ?? totalDe(items))} con tarjeta`
                        : "Enviar pedido con el comprobante"}
                  </button>
                  {numero && (
                    <button
                      type="submit"
                      name="via"
                      value="whatsapp"
                      disabled={enviando}
                      className="boton-whatsapp w-full justify-center py-3.5 text-lg"
                    >
                      Enviar por WhatsApp
                    </button>
                  )}
                  {numero && (
                    <p className="text-center text-sm text-chocolate-600">
                      Por WhatsApp no pagas aquí: lo acordamos en el chat.
                    </p>
                  )}
                </div>
              </form>
              <button
                type="button"
                onClick={() => guardar([])}
                className="mt-3 w-full rounded-full py-2 font-semibold text-chocolate-700 underline-offset-4 hover:underline"
              >
                Vaciar pedido
              </button>
            </>
          )}
        </div>
      </dialog>
    </>
  );
}

/**
 * «− Ingredientes», como en la caja: el cliente toca lo que no quiere. El
 * precio no cambia y siempre queda al menos uno.
 */
function QuitarIngredientes({ item }: { item: ItemPedido }) {
  const [abierto, setAbierto] = useState(false);
  const receta = item.receta ?? [];
  const sin = item.sin ?? [];
  if (!abierto)
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={`Quitar ingredientes de ${item.nombre}`}
        className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
      >
        {sin.length ? "Cambiar ingredientes" : "− Ingredientes"}
      </button>
    );
  const quedan = receta.length - sin.length;
  return (
    <fieldset className="mt-1">
      <legend className="mb-1.5 text-xs font-semibold text-chocolate-600">
        Toca lo que no quieres
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {receta.map((r) => {
          const quitado = sin.includes(r.id);
          return (
            <button
              key={r.id}
              type="button"
              aria-pressed={quitado}
              disabled={!quitado && quedan <= 1}
              onClick={() =>
                cambiarSin(
                  item.id,
                  quitado ? sin.filter((x) => x !== r.id) : [...sin, r.id],
                )
              }
              className="h-9 rounded-full border border-chocolate/15 bg-crema px-3 text-sm transition-colors disabled:opacity-40 aria-pressed:border-fucsia-700 aria-pressed:font-semibold aria-pressed:text-fucsia-700 aria-pressed:line-through"
            >
              {r.nombre}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="h-9 rounded-full bg-chocolate px-3 text-sm font-semibold text-crema"
        >
          Listo
        </button>
      </div>
    </fieldset>
  );
}

/**
 * Las calles de un punto del mapa («Bolívar 5-42 y Oviedo, El Sagrario»),
 * con el buscador abierto de OpenStreetMap. null si no hay calle cerca.
 */
async function calleDe({ lat, lng }: { lat: number; lng: number }) {
  const q = new URLSearchParams({
    lat: String(lat),
    lon: String(lng),
    format: "json",
    zoom: "18",
    addressdetails: "1",
  });
  const r = await fetch(`https://nominatim.openstreetmap.org/reverse?${q}`, {
    headers: { "Accept-Language": "es" },
  });
  const { address: a } = (await r.json()) as {
    address?: Record<string, string>;
  };
  if (!a) return null;
  const calle = [a.road ?? a.pedestrian ?? a.footway, a.house_number]
    .filter(Boolean)
    .join(" ");
  const barrio = a.neighbourhood ?? a.suburb ?? a.quarter ?? a.city_district;
  return [calle, barrio].filter(Boolean).join(", ") || null;
}

function Campo({
  nombre,
  etiqueta,
  placeholder,
  requerido = false,
  valor,
  alCambiar,
  tipo = "text",
  autocompletar = "off",
}: {
  nombre: string;
  etiqueta: string;
  placeholder?: string;
  requerido?: boolean;
  tipo?: "text" | "tel";
  autocompletar?: string;
  /** Controlado (la dirección, que también llena el mapa). */
  valor?: string;
  alCambiar?: (v: string) => void;
}) {
  return (
    <label className="block">
      <span className="font-semibold">{etiqueta}</span>
      <input
        name={nombre}
        required={requerido}
        {...(alCambiar
          ? { value: valor ?? "", onChange: (e) => alCambiar(e.target.value) }
          : {})}
        type={tipo}
        inputMode={tipo === "tel" ? "tel" : undefined}
        maxLength={tipo === "tel" ? 20 : 200}
        placeholder={placeholder}
        autoComplete={autocompletar}
        className="mt-1.5 block w-full rounded-2xl border border-chocolate/15 bg-papel px-4 py-2.5"
      />
    </label>
  );
}

/**
 * Después de enviar: el QR con el enlace para la caja. Al retirar en el
 * local se muestra en el mostrador; el cajero lo escanea y el pedido entra
 * a su caja. Para domicilio el enlace ya va en el mensaje.
 */
function Enviado({
  enlace,
  entrega,
  seguimiento,
  pago,
  alTerminar,
}: {
  enlace: string;
  entrega: Entrega;
  seguimiento?: string;
  pago?: Pago;
  alTerminar: () => void;
}) {
  // SVG generado aquí mismo a partir del enlace (sin servicios externos).
  const qr = renderSVG(enlace, { border: 2 });
  if (seguimiento)
    return (
      <div className="mt-6 text-center">
        <p className="text-lg font-semibold">
          {pago === "tarjeta"
            ? "Pagado. Tu pedido ya está en preparación."
            : "Pedido enviado. Estamos revisando tu transferencia."}
        </p>
        <p className="mt-1 text-chocolate-700">
          {pago === "tarjeta"
            ? entrega === "retiro"
              ? "Pasa a retirarlo a la hora que elegiste; ya no tienes que pagar nada."
              : "Te lo llevamos a la hora que elegiste. Si hace falta, te llamamos."
            : "Cuando la confirmemos, pasa a preparación. Te avisamos por WhatsApp."}
        </p>
        <a
          href={seguimiento}
          className="mt-5 flex w-full items-center justify-center rounded-full bg-fucsia-700 py-3 font-bold text-white"
        >
          Ver cómo va mi pedido
        </a>
        <p className="mt-3 text-sm text-chocolate-700">
          Guarda ese enlace para volver a verlo. Al cerrar esta ventana, tu
          pedido se vacía.
        </p>
        <button
          type="button"
          onClick={alTerminar}
          className="mt-3 w-full rounded-full py-2.5 font-semibold text-chocolate-700 underline-offset-4 hover:underline"
        >
          Listo
        </button>
      </div>
    );
  return (
    <div className="mt-6 text-center">
      <p className="text-lg font-semibold">
        {entrega === "retiro"
          ? "Al llegar, muestra este código en caja."
          : "Listo. Te confirmamos por WhatsApp."}
      </p>
      <div
        role="img"
        aria-label="Código QR del pedido para la caja"
        className="mx-auto mt-4 w-56 overflow-hidden rounded-2xl bg-white p-2 shadow-[0_0_0_1px_rgb(61_28_12/0.1)] [&>svg]:block [&>svg]:size-full"
        // biome-ignore lint/security/noDangerouslySetInnerHtml: SVG propio de uqr, sin texto del usuario
        dangerouslySetInnerHTML={{ __html: qr }}
      />
      <p className="mt-3 text-sm text-chocolate-700">
        Si WhatsApp no se abrió, escríbenos y muestra este código al retirar. Al
        cerrar esta ventana, tu pedido se vacía.
      </p>
      <button
        type="button"
        onClick={alTerminar}
        className="mt-5 w-full rounded-full bg-chocolate py-3 font-bold text-crema"
      >
        Listo
      </button>
    </div>
  );
}
