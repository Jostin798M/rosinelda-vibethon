"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { ErrorDeNegocio } from "@/datos/errores";
import {
  imagenDelFormulario,
  subirImagen,
  validarImagen,
} from "@/datos/medios";
import {
  abrirCuenta,
  agregarRonda,
  cambiarDeMesa,
  cerrarCuentaVacia,
  cobrarMesa,
  lineasDeCuenta,
  quitarDeCuenta,
  quitarGrupoDeCuenta,
} from "@/datos/mesas";
import { puntosPorIdentificacion } from "@/datos/puntos";
import {
  type ClienteFactura,
  cobrarPedido,
  type PagoPedido,
  type ResultadoCobro,
  vistaDelCanje,
} from "@/datos/ventas";
import { db } from "@/db";
import { type EstadoAccion, exito, fallo, textos } from "@/lib/acciones";
import { exigirTurnoActual } from "@/lib/caja-actual";
import { aCentavos } from "@/lib/dinero";
import { idsValidos } from "@/lib/ids";
import { RESULTADOS_DATAFONO } from "@/lib/pago-simulado";
import { esEntrega, leerParaMs } from "@/lib/pedido-web";
import { exigirPermiso } from "@/lib/sesion";

const lineas = z.array(
  z.object({
    productoId: z.number().int().positive(),
    cantidad: z.number().int().positive().max(999),
    nota: z.string().max(120).nullish(),
    grupo: z.string().max(40).nullish(),
    sin: z.array(z.number().int().positive()).max(30).nullish(),
  }),
);

function leerLineas(formData: FormData) {
  try {
    return lineas.parse(JSON.parse(String(formData.get("lineas") ?? "[]")));
  } catch {
    throw new ErrorDeNegocio("No se pudo leer el pedido. Vuelve a intentarlo.");
  }
}

/** Lee forma de pago y cliente. Los errores van al campo que corresponde. */
async function leerCobro(formData: FormData): Promise<{
  errores?: Record<string, string>;
  pago?: PagoPedido;
  cliente?: ClienteFactura;
}> {
  const v = textos(formData);
  const errores: Record<string, string> = {};
  let pago: PagoPedido | undefined;
  if (v.metodo === "efectivo") {
    try {
      pago = {
        metodo: "efectivo",
        recibidoCentavos: aCentavos(v.recibido ?? ""),
      };
    } catch {
      errores.recibido =
        "Escribe cuánto entregó el cliente, por ejemplo 10 o 7,50.";
    }
  } else if (v.metodo === "tarjeta") {
    const resultado = RESULTADOS_DATAFONO.find((r) => r === v.resultado);
    pago = { metodo: "tarjeta", resultado: resultado ?? "aprobada" };
  } else if (v.metodo === "transferencia") {
    const foto = imagenDelFormulario(formData, "comprobante");
    if (!foto) {
      errores.comprobante = "Sube la foto del comprobante de la transferencia.";
    } else {
      try {
        validarImagen(foto);
      } catch (error) {
        errores.comprobante = (error as Error).message;
      }
    }
  } else {
    errores.metodo = "Elige la forma de pago.";
  }

  let cliente: ClienteFactura = { tipo: "consumidor_final" };
  if (v.conDatos === "on") {
    const tipo = v.tipoId;
    if (tipo !== "cedula" && tipo !== "ruc" && tipo !== "pasaporte") {
      errores.identificacion = "Elige el tipo de identificación.";
    } else {
      if (!v.identificacion?.trim())
        errores.identificacion = "Escribe el número.";
      if (!v.nombre?.trim())
        errores.nombre = "Escribe el nombre para la factura.";
      if (v.correo?.trim() && !z.email().safeParse(v.correo.trim()).success) {
        errores.correo = "Revisa el correo.";
      }
      cliente = {
        tipo,
        identificacion: v.identificacion ?? "",
        nombre: v.nombre ?? "",
        correo: v.correo || null,
      };
    }
  }
  if (Object.keys(errores).length) return { errores };
  // Todo bien: recién ahora se sube el comprobante (si no, quedarían fotos
  // de cobros que nunca se hicieron).
  const foto = imagenDelFormulario(formData, "comprobante");
  if (v.metodo === "transferencia" && foto) {
    const comprobanteUrl = await subirImagen(
      foto,
      "comprobantes",
      "transferencia",
    );
    pago = { metodo: "transferencia", comprobanteUrl };
  }
  return { pago, cliente };
}

function despuesDeCobrar(
  r: ResultadoCobro,
  valores: Record<string, string>,
): EstadoAccion {
  if (!r.aprobado) {
    // El pago se rechazó: se queda en el diálogo para probar otro medio.
    return {
      ok: false,
      mensaje: `Pago rechazado: ${r.motivo}`,
      valores,
      vez: Date.now(),
    };
  }
  revalidatePath("/panel", "layout");
  const vuelto = r.vueltoCentavos !== null ? `&vuelto=${r.vueltoCentavos}` : "";
  redirect(`/panel/facturas/${r.facturaId}?nueva=1${vuelto}`);
}

/** Si el pedido vino de la web: cómo se entrega y para cuándo. */
function entregaWeb(formData: FormData) {
  const entrega = formData.get("entrega");
  if (!esEntrega(entrega)) return {};
  const para = Number(formData.get("para"));
  // Si vino del sitio (no por WhatsApp), el pedido guardado se cierra al cobrar.
  const web = Number(formData.get("pedidoWeb"));
  return {
    entrega,
    programadaPara: Number.isSafeInteger(para) ? leerParaMs(para) : null,
    ...(Number.isSafeInteger(web) && web > 0 ? { pedidoWebId: web } : {}),
  };
}

export async function cobrarVentaRapida(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const { errores, pago, cliente } = await leerCobro(formData);
  if (errores || !pago || !cliente) {
    return {
      ok: false,
      mensaje: "Revisa los datos del cobro.",
      errores,
      valores,
      vez: Date.now(),
    };
  }
  let r: ResultadoCobro;
  try {
    const turno = await exigirTurnoActual();
    r = await cobrarPedido(db, {
      turnoId: turno.id,
      pedidoRef: String(formData.get("pedidoRef")),
      usuarioId: user.id,
      lineas: leerLineas(formData),
      cliente,
      pago,
      canjear: formData.get("canjear") === "on",
      // La caja ya avisó si a algo le falta un ingrediente.
      conFaltantes: true,
      nota: String(formData.get("nota") ?? "").slice(0, 200) || null,
      ...entregaWeb(formData),
    });
  } catch (error) {
    return fallo(error, valores);
  }
  return despuesDeCobrar(r, valores);
}

export async function cobrarMesaAccion(
  pedidoId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(pedidoId);
  const { user } = await exigirPermiso("venta:crear");
  const valores = textos(formData);
  const { errores, pago, cliente } = await leerCobro(formData);
  if (errores || !pago || !cliente) {
    return {
      ok: false,
      mensaje: "Revisa los datos del cobro.",
      errores,
      valores,
      vez: Date.now(),
    };
  }
  let r: ResultadoCobro;
  try {
    const turno = await exigirTurnoActual();
    r = await cobrarMesa(db, pedidoId, {
      turnoId: turno.id,
      pedidoRef: String(formData.get("pedidoRef")),
      usuarioId: user.id,
      cliente,
      pago,
      canjear: formData.get("canjear") === "on",
      conFaltantes: true,
    });
  } catch (error) {
    return fallo(error, valores);
  }
  return despuesDeCobrar(r, valores);
}

/**
 * Envía una ronda a la mesa. Si la mesa está libre, la cuenta se abre en
 * ese momento: no hace falta un paso aparte para «abrir la mesa».
 */
export async function enviarRondaAccion(
  mesaId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(mesaId);
  const { user } = await exigirPermiso("venta:crear");
  try {
    const lineasRonda = leerLineas(formData);
    const pedidoId = await abrirCuenta(db, mesaId, user.id);
    await agregarRonda(db, pedidoId, lineasRonda, user.id);
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel/caja", "layout");
  return exito("Ronda agregada a la cuenta.");
}

export async function quitarDeCuentaAccion(itemId: number) {
  idsValidos(itemId);
  const { user } = await exigirPermiso("venta:crear");
  await quitarDeCuenta(db, itemId, user.name);
  revalidatePath("/panel/caja", "layout");
}

export async function cerrarCuentaAccion(pedidoId: number) {
  idsValidos(pedidoId);
  await exigirPermiso("venta:crear");
  await cerrarCuentaVacia(db, pedidoId);
  revalidatePath("/panel/caja", "layout");
  redirect("/panel/caja/mesas");
}

/** Cambio de mesa: mueve la cuenta (o la junta con la de la otra mesa). */
export async function cambiarMesaAccion(
  pedidoId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(pedidoId);
  await exigirPermiso("venta:crear");
  let mesaId: number;
  try {
    ({ mesaId } = await cambiarDeMesa(
      db,
      pedidoId,
      Number(formData.get("destino")),
    ));
  } catch (error) {
    return fallo(error);
  }
  revalidatePath("/panel/caja", "layout");
  redirect(`/panel/caja/mesas/${mesaId}`);
}

/** Quita de la cuenta un helado armado completo (todas sus partes). */
export async function quitarGrupoAccion(pedidoId: number, grupo: string) {
  idsValidos(pedidoId);
  const { user } = await exigirPermiso("venta:crear");
  await quitarGrupoDeCuenta(
    db,
    pedidoId,
    String(grupo).slice(0, 64),
    user.name,
  );
  revalidatePath("/panel/caja", "layout");
}

/**
 * Al escribir la cédula en el cobro: el nombre y el correo que ya tiene
 * (para no volver a escribirlos), cuántas compras lleva para su helado
 * gratis y, si ya lo tiene, cuánto vale en este pedido. Si no es cliente
 * todavía, nada.
 */
export async function puntosClienteAccion(
  identificacion: string,
  pedido: { lineas: string } | { cuenta: number },
) {
  await exigirPermiso("venta:crear");
  const id = z
    .string()
    .trim()
    .regex(/^[A-Za-z0-9]{5,20}$/)
    .safeParse(identificacion);
  if (!id.success) return null;
  const c = await puntosPorIdentificacion(db, id.data);
  if (!c) return null;
  let canje: Awaited<ReturnType<typeof vistaDelCanje>> | null = null;
  if (c.premios > 0) {
    let items: Parameters<typeof vistaDelCanje>[1] = [];
    try {
      if ("cuenta" in pedido) {
        idsValidos(pedido.cuenta);
        items = await lineasDeCuenta(db, pedido.cuenta);
      } else {
        items = lineas.parse(JSON.parse(pedido.lineas));
      }
    } catch {
      items = [];
    }
    canje = await vistaDelCanje(db, items, id.data);
  }
  return {
    nombre: c.nombre,
    correo: c.correo,
    compras: c.compras,
    premios: c.premios,
    faltan: c.faltan,
    canje,
  };
}
