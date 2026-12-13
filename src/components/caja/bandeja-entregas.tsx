"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { entregadaAccion } from "@/app/(gestion)/panel/preparacion/acciones";
import type { OrdenEnPantalla } from "@/datos/preparacion";
import { CANAL_PREPARACION } from "@/lib/canal-preparacion";
import { ENTREGAS } from "@/lib/pedido-web";

const CADA_CUANTO = 4000;

/**
 * En la caja: las órdenes que Preparación ya marcó listas y falta
 * entregar. Un botón con cuántas hay; al abrirlo, cada una con su número
 * y «Entregado». Se actualiza sola, como la pantalla de preparación.
 */
export function BandejaEntregas() {
  const [listas, setListas] = useState<OrdenEnPantalla[]>([]);
  const [, iniciar] = useTransition();
  const dialogo = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let vivo = true;
    let enCurso = false;
    async function pedir() {
      if (enCurso || document.visibilityState !== "visible") return;
      enCurso = true;
      try {
        const r = await fetch("/api/preparacion", { cache: "no-store" });
        if (r.ok && vivo) setListas((await r.json()).listas);
      } catch {
        // Sin conexión: se reintenta en la próxima vuelta.
      } finally {
        enCurso = false;
      }
    }
    pedir();
    const reloj = setInterval(pedir, CADA_CUANTO);
    const alVolver = () => pedir();
    document.addEventListener("visibilitychange", alVolver);
    const canal =
      typeof BroadcastChannel === "undefined"
        ? null
        : new BroadcastChannel(CANAL_PREPARACION);
    canal?.addEventListener("message", alVolver);
    return () => {
      vivo = false;
      clearInterval(reloj);
      document.removeEventListener("visibilitychange", alVolver);
      canal?.close();
    };
  }, []);

  function entregar(id: number) {
    setListas((l) => l.filter((o) => o.id !== id));
    iniciar(() =>
      entregadaAccion(id).then((d) => {
        setListas(d.listas);
        const canal = new BroadcastChannel(CANAL_PREPARACION);
        canal.postMessage("entregada");
        canal.close();
      }),
    );
  }

  if (listas.length === 0) return null;
  // La más antigua primero: es la que lleva más rato esperando.
  const enOrden = [...listas].sort(
    (a, b) => (a.listoEn ?? 0) - (b.listoEn ?? 0),
  );

  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-amarillo pr-4 pl-1.5 text-sm font-bold text-cacao"
      >
        <span className="grid size-8 place-items-center rounded-full bg-cacao font-titulo text-base text-amarillo tabular-nums">
          {listas.length}
        </span>
        {listas.length === 1 ? "Lista para entregar" : "Listas para entregar"}
      </button>
      {/* biome-ignore lint/a11y/useKeyWithClickEvents: tocar fuera cierra; con teclado cierra Escape (diálogo nativo) */}
      <dialog
        ref={dialogo}
        aria-label="Órdenes listas para entregar"
        onClick={(e) => {
          if (e.target === e.currentTarget) dialogo.current?.close();
        }}
        className="m-auto w-[min(100%-2rem,28rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-2xl">Listas para entregar</h2>
              <p className="mt-1 text-sm text-chocolate-600">
                Llama el número, entrega y toca «Entregado».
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
          <ul className="mt-5 space-y-2">
            {enOrden.map((o) => (
              <li
                key={o.id}
                className="flex items-center gap-4 rounded-2xl bg-papel p-3 pl-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
              >
                <span className="font-titulo text-3xl tabular-nums">
                  #{o.numero}
                </span>
                <span className="min-w-0 flex-1 text-sm">
                  <span className="block font-semibold">
                    {o.entrega ? ENTREGAS[o.entrega] : o.destino}
                  </span>
                  <span className="block truncate text-chocolate-600">
                    {o.platos
                      .map((p) =>
                        p.cantidad > 1
                          ? `${p.cantidad} × ${p.nombre}`
                          : p.nombre,
                      )
                      .join(", ")}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => entregar(o.id)}
                  className="h-11 shrink-0 rounded-full bg-verde px-4 text-sm font-semibold text-crema"
                >
                  Entregado
                </button>
              </li>
            ))}
          </ul>
        </div>
      </dialog>
    </>
  );
}
