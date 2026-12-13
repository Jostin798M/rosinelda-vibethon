import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BotonTema } from "@/components/tema/boton-tema";
import {
  type PasoSeguimiento,
  type SeguimientoPedidoWeb,
  seguimientoPedidoWeb,
} from "@/datos/pedidos-web";
import { db } from "@/db";
import { formatearDolares } from "@/lib/dinero";
import { urlMedio } from "@/lib/medios";
import { ENTREGAS, textoDePara } from "@/lib/pedido-web";
import { Actualizar } from "./actualizar";

export const metadata: Metadata = {
  title: "Tu pedido",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

/**
 * Seguimiento de un pedido enviado desde el sitio. No pide cuenta: la
 * clave al azar del enlace es lo que da acceso.
 */
export default function PaginaPedido({ params }: PageProps<"/pedido/[clave]">) {
  return (
    <div className="min-h-dvh bg-crema text-chocolate">
      <header className="bg-fucsia-fondo text-leche">
        <div className="mx-auto flex h-16 max-w-2xl items-center gap-3 px-5">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            aria-label="Rosinelda, inicio"
          >
            <Image
              src={urlMedio("sitio/logo-insignia.png")}
              alt=""
              width={40}
              height={40}
              className="rounded-full ring-2 ring-leche/80"
            />
            <span className="font-titulo text-2xl">Rosinelda</span>
          </Link>
          <div className="ml-auto">
            <BotonTema className="relative grid bg-white/15 text-leche" />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-2xl px-5 py-8 sm:py-12">
        <Suspense
          fallback={
            <p className="text-center text-chocolate-600">
              Buscando tu pedido…
            </p>
          }
        >
          <Pedido params={params} />
        </Suspense>
      </main>
    </div>
  );
}

async function Pedido({
  params,
}: {
  params: PageProps<"/pedido/[clave]">["params"];
}) {
  const p = await seguimientoPedidoWeb(db, (await params).clave);
  if (!p) notFound();
  const enCurso = p.paso !== "entregado" && p.paso !== "rechazado";
  return (
    <>
      {enCurso && <Actualizar />}
      <p className="font-semibold text-fucsia-700">Hola, {p.nombre}</p>
      <h1 className="mt-1 text-4xl leading-tight sm:text-5xl">{titulo(p)}</h1>
      <p className="mt-3 text-lg text-chocolate-700">{bajada(p)}</p>

      {p.paso === "rechazado" ? (
        <p className="mt-6 rounded-2xl bg-rojo/10 px-5 py-4">
          <span className="block font-semibold text-rojo-texto">
            El local no pudo atenderlo
          </span>
          {p.motivoRechazo}
        </p>
      ) : (
        <Pasos p={p} />
      )}

      <section
        aria-labelledby="titulo-detalle"
        className="mt-8 rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:p-6"
      >
        <h2 id="titulo-detalle" className="text-2xl">
          Lo que pediste
        </h2>
        <p className="mt-1 text-chocolate-600">
          {ENTREGAS[p.entrega]} ·{" "}
          {p.programadaPara
            ? `para ${textoDePara(+p.programadaPara)}`
            : "lo antes posible"}{" "}
          · pagas con {p.metodoPago}
        </p>
        <ul className="mt-4 divide-y divide-chocolate/10">
          {p.lineas.map((l) => (
            <li
              key={l.productoId}
              className="flex justify-between gap-4 py-2.5"
            >
              <span className="min-w-0">
                <span className="tabular-nums">{l.cantidad} × </span>
                {l.nombre}
                {l.sinNombres?.length ? (
                  <span className="block text-sm text-chocolate-600">
                    Sin {l.sinNombres.join(", ").toLowerCase()}
                  </span>
                ) : null}
              </span>
              <span className="shrink-0 tabular-nums">
                {formatearDolares(l.precioCentavos * l.cantidad)}
              </span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex items-baseline justify-between gap-4 border-t border-chocolate/15 pt-3">
          <span className="font-semibold">
            {p.cobradoTotal != null
              ? "Total pagado"
              : p.aPagarCentavos != null
                ? "Total a pagar"
                : "Total según la carta"}
            <span className="block text-sm font-normal text-chocolate-600">
              {p.cobradoTotal != null || p.aPagarCentavos != null
                ? "IVA incluido"
                : "más IVA"}
            </span>
          </span>
          <span className="font-titulo text-3xl tabular-nums">
            {formatearDolares(
              p.cobradoTotal ?? p.aPagarCentavos ?? p.totalCentavos,
            )}
          </span>
        </p>
      </section>

      <p className="mt-6 text-sm text-chocolate-600">
        {enCurso
          ? "Esta página se actualiza sola. Aquí no se cobra nada."
          : "Gracias por pedir en Rosinelda."}{" "}
        <Link
          href="/carta"
          className="font-semibold text-fucsia-700 underline-offset-4 hover:underline"
        >
          Volver a la carta
        </Link>
      </p>
    </>
  );
}

function titulo(p: SeguimientoPedidoWeb) {
  switch (p.paso) {
    case "recibido":
      return p.metodoPago === "transferencia"
        ? "Revisando tu transferencia"
        : "Recibimos tu pedido";
    case "preparando":
      return "Lo estamos preparando";
    case "listo":
      return p.entrega === "retiro" ? "Ya está listo" : "Ya sale para tu casa";
    case "entregado":
      return "Pedido entregado";
    case "rechazado":
      return "No pudimos atender tu pedido";
  }
}

function bajada(p: SeguimientoPedidoWeb) {
  const numero = p.numero ? ` Es el número ${p.numero}.` : "";
  switch (p.paso) {
    case "recibido":
      return p.metodoPago === "transferencia"
        ? "La caja está mirando tu comprobante. Cuando lo confirme, pasa a preparación y te avisamos por WhatsApp."
        : "La caja ya lo tiene.";
    case "preparando":
      return p.programadaPara && +p.programadaPara > Date.now()
        ? `Ya está pagado. Lo tendremos listo para ${textoDePara(+p.programadaPara)}.${numero}`
        : `Ya está pagado y en preparación.${numero}`;
    case "listo":
      return p.entrega === "retiro"
        ? `Pasa por el mostrador.${numero}`
        : `Va en camino.${numero}`;
    case "entregado":
      return "Que lo disfrutes.";
    case "rechazado":
      return "Puedes armar otro pedido o escribirnos.";
  }
}

const PASOS: { id: PasoSeguimiento; texto: string }[] = [
  { id: "recibido", texto: "Recibido" },
  { id: "preparando", texto: "En preparación" },
  { id: "listo", texto: "Listo" },
  { id: "entregado", texto: "Entregado" },
];

function Pasos({ p }: { p: SeguimientoPedidoWeb }) {
  const actual = PASOS.findIndex((x) => x.id === p.paso);
  return (
    <ol className="mt-7 grid grid-cols-4 gap-2" aria-label="Estado del pedido">
      {PASOS.map((x, i) => {
        const hecho = i <= actual;
        return (
          <li
            key={x.id}
            aria-current={i === actual ? "step" : undefined}
            className="min-w-0"
          >
            <span
              className={`block h-2 rounded-full ${hecho ? "bg-fucsia-700" : "bg-chocolate/15"}`}
            />
            <span
              className={`mt-2 block text-sm leading-tight ${i === actual ? "font-bold" : hecho ? "" : "text-chocolate-600"}`}
            >
              {x.id === "listo" && p.entrega === "domicilio"
                ? "En camino"
                : x.texto}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
