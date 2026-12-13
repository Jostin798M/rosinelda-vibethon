"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  aprobarPedidoWebAccion,
  rechazarPedidoWebAccion,
} from "@/app/(gestion)/panel/caja/pedidos-web-acciones";
import type { PedidoWebPendiente } from "@/datos/pedidos-web";
import { formatearDolares } from "@/lib/dinero";
import { ENTREGAS, enlaceWhatsApp, textoDePara } from "@/lib/pedido-web";

const CADA_CUANTO = 8000;

/** «hace 3 min», «hace 1 h». */
function haceCuanto(fecha: string | Date) {
  const min = Math.max(0, Math.round((Date.now() - +new Date(fecha)) / 60_000));
  return min < 60 ? `hace ${min} min` : `hace ${Math.floor(min / 60)} h`;
}

const listaDe = (p: PedidoWebPendiente) =>
  p.lineas
    .map(
      (l) =>
        (l.cantidad > 1 ? `${l.cantidad} × ${l.nombre}` : l.nombre) +
        (l.sinNombres?.length
          ? ` (sin ${l.sinNombres.join(", ").toLowerCase()})`
          : ""),
    )
    .join(", ");

/** Mensaje de WhatsApp: el pago se confirmó y el pedido ya se prepara. */
function textoConfirmacion(p: PedidoWebPendiente) {
  const cuando = p.programadaPara
    ? ` para ${textoDePara(+new Date(p.programadaPara))}`
    : "";
  return [
    `Hola, ${p.nombre}. Te escribimos de Rosinelda: confirmamos tu transferencia y tu pedido (${listaDe(p)}) ya está en preparación.`,
    p.entrega === "retiro"
      ? `Te esperamos en el local${cuando}.`
      : `Lo llevamos a ${p.direccion ?? "tu dirección"}${cuando}.`,
    `Puedes ver cómo va aquí: ${location.origin}/pedido/${p.clave}`,
  ].join("\n\n");
}

/** Mensaje de WhatsApp para avisarle que no se puede atender, con el motivo. */
function textoRechazo(p: PedidoWebPendiente, motivo: string) {
  return [
    `Hola, ${p.nombre}. Te escribimos de Rosinelda: lo sentimos, no podemos atender tu pedido (${listaDe(p)}).`,
    `Motivo: ${motivo}`,
    `Lo puedes ver aquí: ${location.origin}/pedido/${p.clave}`,
    "Si quieres, arma otro pedido en la carta o escríbenos por aquí.",
  ].join("\n\n");
}

/**
 * En la caja: los pedidos que llegaron desde el sitio (no por WhatsApp).
 * Un botón con cuántos esperan; al abrirlo, cada pedido con «Cargar en la
 * caja» (entra al carrito y se cobra con el flujo normal) o «No se puede»
 * con un motivo que el cliente ve en su enlace. Se actualiza sola.
 */
export function BandejaPedidosWeb() {
  const [pedidos, setPedidos] = useState<PedidoWebPendiente[]>([]);
  const [rechazando, setRechazando] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Recién rechazado: el enlace para avisarle al cliente por WhatsApp.
  const [avisar, setAvisar] = useState<{
    nombre: string;
    url: string;
    aprobado: boolean;
  } | null>(null);
  const [enCurso, iniciar] = useTransition();
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let vivo = true;
    let ocupado = false;
    async function pedir() {
      if (ocupado || document.visibilityState !== "visible") return;
      ocupado = true;
      try {
        const r = await fetch("/api/pedidos-web", { cache: "no-store" });
        if (r.ok && vivo) setPedidos((await r.json()).pedidos);
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      } finally {
        ocupado = false;
      }
    }
    pedir();
    const reloj = setInterval(pedir, CADA_CUANTO);
    document.addEventListener("visibilitychange", pedir);
    return () => {
      vivo = false;
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", pedir);
    };
  }, []);

  function rechazar(p: PedidoWebPendiente, motivo: string) {
    setError(null);
    iniciar(async () => {
      const r = await rechazarPedidoWebAccion(p.id, motivo);
      if (!r.ok) return setError(r.mensaje);
      setPedidos(r.pedidos);
      setRechazando(null);
      setAvisar({
        nombre: p.nombre,
        url: enlaceWhatsApp(p.telefono, textoRechazo(p, motivo.trim())),
        aprobado: false,
      });
    });
  }

  function aprobar(p: PedidoWebPendiente) {
    setError(null);
    iniciar(async () => {
      const r = await aprobarPedidoWebAccion(p.id);
      if (!r.ok) return setError(r.mensaje);
      setPedidos(r.pedidos);
      setAvisar({
        nombre: p.nombre,
        url: enlaceWhatsApp(p.telefono, textoConfirmacion(p)),
        aprobado: true,
      });
    });
  }

  if (pedidos.length === 0 && !avisar) return null;

  return (
    <>
      {pedidos.length > 0 && (
        <button
          type="button"
          onClick={() => dialogo.current?.showModal()}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-fucsia-700 pr-4 pl-1.5 text-sm font-bold text-white"
        >
          <span className="grid size-8 place-items-center rounded-full bg-white font-titulo text-base text-fucsia-700 tabular-nums">
            {pedidos.length}
          </span>
          {pedidos.length === 1 ? "Pedido de la web" : "Pedidos de la web"}
        </button>
      )}
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: tocar fuera cierra; con teclado cierra Escape (diálogo nativo) */}
      <dialog
        ref={dialogo}
        aria-labelledby="titulo-pedidos-web"
        onClose={() => setAvisar(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogo.current?.close();
        }}
        className="m-auto w-[min(100%-2rem,32rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <div className="max-h-[calc(100dvh-2rem)] overflow-y-auto p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="titulo-pedidos-web" className="text-2xl">
                Pedidos de la web
              </h2>
              <p className="mt-1 text-sm text-chocolate-600">
                Transferencias por revisar. Mira el comprobante: si el monto
                cuadra, apruébalo y pasa a preparación.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              Cerrar
            </button>
          </div>
          {avisar && (
            <output className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amarillo/40 px-4 py-3">
              <p className="font-semibold">
                {avisar.aprobado
                  ? `Aprobado: ya está en preparación. Avísale a ${avisar.nombre}.`
                  : `Rechazado. Avísale a ${avisar.nombre}.`}
              </p>
              <a
                href={avisar.url}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setAvisar(null)}
                className="boton-whatsapp h-11 text-sm"
              >
                {avisar.aprobado
                  ? "Confirmarle por WhatsApp"
                  : "Avisarle por WhatsApp"}
              </a>
            </output>
          )}
          {pedidos.length === 0 && !avisar && (
            <p className="mt-4 text-chocolate-600">No hay pedidos esperando.</p>
          )}
          {error && (
            <p role="alert" className="mt-4 font-semibold text-rojo-texto">
              {error}
            </p>
          )}
          <ul className="mt-5 space-y-3">
            {pedidos.map((p) => (
              <li
                key={p.id}
                className="rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
              >
                <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <p className="font-semibold">{p.nombre}</p>
                  <p className="text-sm text-chocolate-600">
                    {haceCuanto(p.creadoEn)}
                  </p>
                </div>
                <p className="mt-1 text-sm">
                  <span className="font-semibold">{ENTREGAS[p.entrega]}</span>
                  {" · "}
                  {p.programadaPara
                    ? `para ${textoDePara(+new Date(p.programadaPara))}`
                    : "lo antes posible"}
                  {" · "}
                  <span className="font-semibold">paga con {p.metodoPago}</span>
                  {" · "}
                  {p.telefono}
                </p>
                {p.direccion && (
                  <p className="mt-0.5 text-sm break-words text-chocolate-600">
                    {p.direccion}
                  </p>
                )}
                <p className="mt-2 text-sm break-words">{listaDe(p)}</p>
                <p className="mt-1 text-sm">
                  Debe transferir{" "}
                  <strong className="tabular-nums">
                    {p.aPagarCentavos != null
                      ? formatearDolares(p.aPagarCentavos)
                      : `${formatearDolares(p.totalCentavos)} más IVA`}
                  </strong>
                </p>
                {p.comprobanteUrl && (
                  <a
                    href={p.comprobanteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2 block w-fit"
                  >
                    {/* biome-ignore lint/performance/noImgElement: vista previa del comprobante subido, sin optimizar */}
                    <img
                      src={p.comprobanteUrl}
                      alt={`Comprobante de la transferencia de ${p.nombre}`}
                      className="max-h-64 w-auto rounded-xl bg-white object-contain shadow-[0_0_0_1px_rgb(61_28_12/0.12)]"
                    />
                    <span className="mt-1 block text-xs font-semibold text-fucsia-700">
                      Ver en grande
                    </span>
                  </a>
                )}
                {rechazando === p.id ? (
                  <form
                    className="mt-3 space-y-2"
                    action={(f) => rechazar(p, String(f.get("motivo")))}
                  >
                    <label className="block text-sm">
                      <span className="font-semibold">
                        ¿Por qué no se puede? El cliente lo verá.
                      </span>
                      <input
                        name="motivo"
                        required
                        maxLength={200}
                        autoFocus
                        placeholder="Hoy no hay mango; no llegamos a esa zona"
                        className="mt-1 block w-full rounded-xl border border-chocolate/15 bg-crema px-3 py-2"
                      />
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="submit"
                        disabled={enCurso}
                        className="h-11 rounded-full bg-rojo px-4 text-sm font-semibold text-white disabled:opacity-60"
                      >
                        Rechazar
                      </button>
                      <button
                        type="button"
                        onClick={() => setRechazando(null)}
                        className="h-11 rounded-full px-4 text-sm font-semibold text-chocolate-600"
                      >
                        Volver
                      </button>
                    </div>
                  </form>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={enCurso}
                      onClick={() => aprobar(p)}
                      className="inline-flex h-11 items-center rounded-full bg-cacao px-4 text-sm font-semibold text-leche disabled:opacity-60"
                    >
                      Aprobar pago
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setRechazando(p.id);
                      }}
                      className="h-11 rounded-full px-4 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
                    >
                      No se puede
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
