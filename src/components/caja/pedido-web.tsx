"use client";

import { useEffect, useRef, useState } from "react";
import {
  ENTREGAS,
  type Entrega,
  esEntrega,
  type LineaWeb,
  textoDePara,
} from "@/lib/pedido-web";
import type { ProductoCaja } from "./pedido";

export type PedidoWeb = {
  lineas: LineaWeb[];
  entrega: Entrega;
  /** Para cuándo (ms), si el cliente eligió día y hora. */
  para: number | null;
  /** Si se envió desde el sitio (no por WhatsApp): el pedido guardado. */
  webId?: number;
  /** Cómo dijo que paga (los de la web: tarjeta o transferencia). */
  pago?: "tarjeta" | "transferencia";
  /** Nota para preparación: a quién, a dónde y lo que escribió el cliente. */
  nota?: string;
};

const CLAVE = "rosinelda-pedido-web";

/**
 * Sin caja abierta no se puede cargar el pedido: se guarda en esta pestaña
 * y se carga solo cuando la persona abre su caja.
 */
export function GuardarPedidoWeb({ pedido }: { pedido: PedidoWeb }) {
  useEffect(() => {
    sessionStorage.setItem(CLAVE, JSON.stringify(pedido));
    history.replaceState(null, "", "/panel/caja");
  }, [pedido]);
  return (
    <output className="mb-6 block max-w-2xl rounded-2xl bg-amarillo/40 px-4 py-3 font-semibold">
      Hay un pedido de la web esperando ({ENTREGAS[pedido.entrega]}
      {pedido.para ? `, para ${textoDePara(pedido.para)}` : ""}). Abre tu caja y
      se carga solo.
    </output>
  );
}

function leerGuardado(): PedidoWeb | null {
  try {
    const x = JSON.parse(sessionStorage.getItem(CLAVE) ?? "null");
    sessionStorage.removeItem(CLAVE);
    return x && Array.isArray(x.lineas) && esEntrega(x.entrega)
      ? { ...x, para: typeof x.para === "number" ? x.para : null }
      : null;
  } catch {
    return null;
  }
}

/**
 * Carga una sola vez el pedido de la web (del enlace o el que quedó
 * esperando) en el carrito de la caja. Los productos agotados o que ya no
 * existen no entran: se avisan para que el cajero lo diga por WhatsApp.
 */
export function usePedidoWeb(
  desdeEnlace: PedidoWeb | null,
  productos: readonly ProductoCaja[],
  cargar: (lineas: LineaWeb[], pedido: PedidoWeb) => void,
) {
  const hecho = useRef(false);
  const [aviso, setAviso] = useState<{
    entrega: Entrega;
    faltan: string[];
    cargados: number;
  } | null>(null);

  useEffect(() => {
    if (hecho.current) return;
    hecho.current = true;
    const pedido = desdeEnlace ?? leerGuardado();
    if (desdeEnlace) sessionStorage.removeItem(CLAVE);
    if (!pedido) return;
    history.replaceState(null, "", "/panel/caja");
    const porId = new Map(productos.map((p) => [p.id, p]));
    const entran: LineaWeb[] = [];
    const faltan: string[] = [];
    for (const l of pedido.lineas) {
      const p = porId.get(l.productoId);
      if (!p) faltan.push("un producto que ya no está en la carta");
      else if (p.estado === "agotado") faltan.push(p.nombre);
      else entran.push(l);
    }
    cargar(entran, pedido);
    setAviso({ entrega: pedido.entrega, faltan, cargados: entran.length });
  }, [desdeEnlace, productos, cargar]);

  return { aviso, cerrarAviso: () => setAviso(null) };
}

export function AvisoPedidoWeb({
  aviso,
  alCerrar,
}: {
  aviso: { entrega: Entrega; faltan: string[]; cargados: number };
  alCerrar: () => void;
}) {
  return (
    <output className="mb-5 flex items-start justify-between gap-4 rounded-2xl bg-amarillo/40 px-4 py-3">
      <div>
        <p className="font-semibold">
          {aviso.cargados > 0
            ? `Pedido de la web cargado · ${ENTREGAS[aviso.entrega]}`
            : "El pedido de la web no se pudo cargar"}
        </p>
        {aviso.faltan.length > 0 && (
          <p className="mt-0.5 text-sm">
            No entró por estar agotado: {aviso.faltan.join(", ")}. Avísale al
            cliente.
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={alCerrar}
        className="shrink-0 text-sm font-semibold underline-offset-4 hover:underline"
      >
        Entendido
      </button>
    </output>
  );
}
