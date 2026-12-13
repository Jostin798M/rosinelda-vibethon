"use server";

import { listarCuentas } from "@/datos/cuentas-bancarias";
import { ErrorDeNegocio } from "@/datos/errores";
import {
  borrarImagen,
  imagenDelFormulario,
  subirImagen,
  validarImagen,
} from "@/datos/medios";
import {
  enviarPedidoWebConTransferencia,
  pagarPedidoWebConTarjeta,
  totalAPagar,
} from "@/datos/pagos-web";
import { db } from "@/db";
import { RESULTADOS_DATAFONO } from "@/lib/pago-simulado";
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
 * Las líneas que llegan del navegador, vueltas a leer con los mismos
 * límites del enlace de WhatsApp (nada se da por bueno).
 */
function lineasLimpias(crudas: unknown): LineaWeb[] {
  if (!Array.isArray(crudas)) return [];
  return decodificarPedido(
    codificarPedido(
      crudas
        .filter(
          (l) =>
            Number.isSafeInteger(l?.productoId) &&
            Number.isSafeInteger(l?.cantidad),
        )
        .map((l) => ({
          productoId: l.productoId,
          cantidad: l.cantidad,
          sin: Array.isArray(l.sin)
            ? l.sin.filter(
                (x: unknown) =>
                  typeof x === "number" && Number.isSafeInteger(x) && x > 0,
              )
            : undefined,
        })),
    ),
  );
}

/**
 * Lo que necesita la hoja para pagar: el total exacto (con IVA y
 * promociones de la base) y las cuentas para transferir.
 */
export async function cotizarPedidoSitio(crudas: unknown) {
  const lineas = lineasLimpias(crudas);
  if (lineas.length === 0) return null;
  try {
    const [totales, cuentas] = await Promise.all([
      totalAPagar(db, lineas),
      listarCuentas(db, { soloActivas: true }),
    ]);
    return {
      totalCentavos: totales.totalCentavos,
      ivaCentavos: totales.ivaCentavos,
      cuentas,
    };
  } catch (e) {
    if (e instanceof ErrorDeNegocio) return null;
    throw e;
  }
}

/**
 * El cliente envía su pedido desde el sitio, sin iniciar sesión, y lo paga:
 * con tarjeta (datáfono simulado) queda pagado y va directo a preparación;
 * con transferencia sube el comprobante y espera a que la caja lo apruebe.
 */
export async function enviarPedidoSitio(form: FormData) {
  let d: DatosPedidoSitio;
  try {
    d = JSON.parse(String(form.get("datos") ?? ""));
  } catch {
    return { ok: false as const, mensaje: "No se pudo leer el pedido." };
  }
  const lineas = lineasLimpias(d?.lineas);
  if (!esEntrega(d?.entrega))
    return { ok: false as const, mensaje: "Elige cómo lo recibes." };
  const texto = (x: unknown) => String(x ?? "").slice(0, 200);
  const nuevo = {
    lineas,
    entrega: d.entrega,
    programadaPara: d.para ? leerPara(texto(d.para)) : null,
    nombre: texto(d.nombre),
    telefono: texto(d.telefono),
    direccion: texto(d.direccion),
    referencia: texto(d.referencia),
    ubicacion: texto(d.ubicacion),
    nota: texto(d.nota),
  };
  let subida: string | null = null;
  try {
    if (d.metodoPago === "tarjeta") {
      const resultado =
        RESULTADOS_DATAFONO.find((r) => r === form.get("resultado")) ??
        "aprobada";
      return await pagarPedidoWebConTarjeta(db, nuevo, resultado);
    }
    if (d.metodoPago !== "transferencia")
      return {
        ok: false as const,
        mensaje: "Elige cómo pagas: tarjeta o transferencia.",
      };
    // Solo imágenes (JPG, PNG, WebP o AVIF) y de hasta 3 MB.
    const foto = imagenDelFormulario(form, "comprobante");
    if (!foto)
      return {
        ok: false as const,
        mensaje: "Adjunta la foto del comprobante de la transferencia.",
      };
    validarImagen(foto);
    subida = await subirImagen(foto, "comprobantes", "transferencia-web");
    const { clave } = await enviarPedidoWebConTransferencia(db, {
      ...nuevo,
      comprobanteUrl: subida,
    });
    return { ok: true as const, clave };
  } catch (e) {
    // Si el pedido no se guardó, la foto no queda suelta.
    await borrarImagen(subida);
    if (e instanceof ErrorDeNegocio)
      return { ok: false as const, mensaje: e.message };
    throw e;
  }
}
