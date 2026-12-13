"use server";

import { ErrorDeNegocio } from "@/datos/errores";
import { crearPedidoWeb } from "@/datos/pedidos-web";
import { db } from "@/db";
import type { PagoPedidoWeb } from "@/db/esquema";
import {
  codificarPedido,
  decodificarPedido,
  esEntrega,
  type LineaWeb,
  leerPara,
} from "@/lib/pedido-web";

export type DatosPedidoSitio = {
  lineas: LineaWeb[];
  entrega: string;
  /** Tarjeta o transferencia (la web no acepta efectivo). */
  metodoPago: string;
  /** «2026-12-14T15:30» o vacío para «lo antes posible». */
  para: string;
  nombre: string;
  telefono: string;
  direccion: string;
  referencia: string;
  ubicacion: string;
  nota: string;
};

/**
 * El cliente envía su pedido desde el sitio, sin iniciar sesión. Nada de
 * lo que llega se da por bueno: las líneas se vuelven a leer con los
 * mismos límites del enlace de WhatsApp y los precios salen de la base.
 */
export async function enviarPedidoSitio(d: DatosPedidoSitio) {
  const lineas = Array.isArray(d?.lineas)
    ? decodificarPedido(
        codificarPedido(
          d.lineas
            .filter(
              (l) =>
                Number.isSafeInteger(l?.productoId) &&
                Number.isSafeInteger(l?.cantidad),
            )
            .map((l) => ({
              productoId: l.productoId,
              cantidad: l.cantidad,
              sin: Array.isArray(l.sin)
                ? l.sin.filter((x) => Number.isSafeInteger(x) && x > 0)
                : undefined,
            })),
        ),
      )
    : [];
  if (!esEntrega(d?.entrega))
    return { ok: false as const, mensaje: "Elige cómo lo recibes." };
  const texto = (x: unknown) => String(x ?? "").slice(0, 200);
  try {
    const { clave } = await crearPedidoWeb(db, {
      lineas,
      entrega: d.entrega,
      metodoPago: d.metodoPago as PagoPedidoWeb,
      programadaPara: d.para ? leerPara(texto(d.para)) : null,
      nombre: texto(d.nombre),
      telefono: texto(d.telefono),
      direccion: texto(d.direccion),
      referencia: texto(d.referencia),
      ubicacion: texto(d.ubicacion),
      nota: texto(d.nota),
    });
    return { ok: true as const, clave };
  } catch (e) {
    if (e instanceof ErrorDeNegocio)
      return { ok: false as const, mensaje: e.message };
    throw e;
  }
}
