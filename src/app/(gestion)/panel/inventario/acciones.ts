"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { eliminarConDeshacer } from "@/datos/deshacer";
import {
  cambiarImagenInsumo,
  crearInsumo,
  darDeBajaLote,
  editarInsumo,
  registrarAjuste,
  registrarIngreso,
  registrarMerma,
} from "@/datos/inventario";
import {
  borrarImagen,
  imagenDelFormulario,
  subirImagen,
  validarImagen,
} from "@/datos/medios";
import { db } from "@/db";
import { MOTIVOS_AJUSTE, TIPOS_INSUMO, UNIDADES } from "@/db/esquema";
import {
  type EstadoAccion,
  exito,
  fallo,
  falloDeValidacion,
  textos,
} from "@/lib/acciones";
import { aCentavos } from "@/lib/dinero";
import { deDiaDeEcuador, diaDeEcuador } from "@/lib/fechas";
import { idsValidos } from "@/lib/ids";
import { exigirPermiso, exigirSesion } from "@/lib/sesion";

const entero = (mensaje: string, minimo = 0) =>
  z
    .string()
    .trim()
    .regex(/^\d+$/, mensaje)
    .transform(Number)
    .refine((n) => Number.isSafeInteger(n) && n >= minimo, mensaje);

const capacidad = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    if (!/^\d+$/.test(v) || Number(v) <= 0) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un número entero mayor que cero, o déjalo vacío.",
      });
      return z.NEVER;
    }
    return Number(v);
  });

const tipo = z.enum(TIPOS_INSUMO, { message: "Elige el tipo." });

/** Días opcionales (vacío = sin definir). */
const dias = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    if (!/^\d+$/.test(v) || Number(v) <= 0 || Number(v) > 3650) {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un número de días mayor que cero, o déjalo vacío.",
      });
      return z.NEVER;
    }
    return Number(v);
  });

const dineroOpcional = z
  .string()
  .trim()
  .transform((v, ctx) => {
    if (v === "") return null;
    try {
      return aCentavos(v);
    } catch {
      ctx.addIssue({
        code: "custom",
        message: "Escribe un monto como 12 o 12,50.",
      });
      return z.NEVER;
    }
  });

const fechaOpcional = (hora: number, minuto = 0) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const f = deDiaDeEcuador(v, hora, minuto);
      if (!f) {
        ctx.addIssue({ code: "custom", message: "Elige una fecha válida." });
        return z.NEVER;
      }
      return f;
    });

const esquemaNuevo = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del insumo.").max(80),
  unidad: z.enum(UNIDADES, { message: "Elige la unidad." }),
  tipo,
  capacidad,
  stockMinimo: entero("Escribe un número entero, cero o mayor."),
  stockInicial: entero("Escribe un número entero, cero o mayor."),
  diasEntrega: dias,
  vidaUtilDias: dias,
  costo: dineroOpcional,
  entrada: fechaOpcional(12),
  expira: fechaOpcional(23, 59),
});

const esquemaEdicion = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del insumo.").max(80),
  tipo,
  capacidad,
  stockMinimo: entero("Escribe un número entero, cero o mayor."),
  diasEntrega: dias,
  vidaUtilDias: dias,
});

const esquemaIngreso = z.object({
  cantidad: entero("Escribe cuánto llegó: un número entero mayor que cero.", 1),
  nota: z.string().trim().max(200),
  costo: dineroOpcional,
  entrada: fechaOpcional(12),
  // Vence al terminar ese día.
  expira: fechaOpcional(23, 59),
});

const esquemaMerma = z.object({
  cantidad: entero(
    "Escribe cuánto se perdió: un número entero mayor que cero.",
    1,
  ),
  motivo: z.enum(
    MOTIVOS_AJUSTE.filter((m) => m !== "conteo") as [
      Exclude<(typeof MOTIVOS_AJUSTE)[number], "conteo">,
      ...Exclude<(typeof MOTIVOS_AJUSTE)[number], "conteo">[],
    ],
    { message: "Elige qué pasó." },
  ),
  nota: z.string().trim().max(200),
});

const esquemaAjuste = z.object({
  stockContado: entero(
    "Escribe lo que contaste: un número entero, cero o mayor.",
  ),
  nota: z.string().trim().min(1, "Escribe el motivo del ajuste.").max(200),
});

/** Si entra hoy, con la hora de ahora (para el orden del historial). */
function entradaDe(fecha: Date | null) {
  return fecha && diaDeEcuador(fecha) !== diaDeEcuador() ? fecha : new Date();
}

function refrescar() {
  revalidatePath("/panel", "layout");
}

/**
 * Aplica lo que se eligió en el campo de foto: una foto nueva, quitarla o
 * nada. La foto anterior se borra del almacenamiento después de guardar.
 */
async function aplicarFoto(id: number, nombre: string, formData: FormData) {
  const nueva = imagenDelFormulario(formData);
  if (!nueva && formData.get("quitarImagen") !== "1") return;
  const url = nueva ? await subirImagen(nueva, "insumos", nombre) : null;
  await borrarImagen(await cambiarImagenInsumo(db, id, url));
}

export async function crearInsumoAccion(
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  // En el formulario, una cantidad vacía es cero («si todavía no llega,
  // déjalo en 0»).
  for (const campo of ["stockInicial", "stockMinimo"])
    if (!valores[campo]?.trim()) valores[campo] = "0";
  for (const campo of [
    "diasEntrega",
    "vidaUtilDias",
    "costo",
    "entrada",
    "expira",
  ])
    valores[campo] ??= "";
  const r = esquemaNuevo.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  const foto = imagenDelFormulario(formData);
  let id: number;
  try {
    // La foto se revisa antes de crear, para no dejar un insumo a medias.
    if (foto) validarImagen(foto);
    const { costo, entrada, expira, ...datos } = r.data;
    id = await crearInsumo(
      db,
      {
        ...datos,
        lote: {
          costoCentavos: costo,
          entradaEn: entradaDe(entrada),
          expiraEn: expira,
        },
      },
      user.id,
    );
  } catch (error) {
    return fallo(error, valores);
  }
  try {
    await aplicarFoto(id, r.data.nombre, formData);
  } catch (error) {
    // El insumo ya existe: se abre igual y la foto se puede volver a subir.
    console.error("No se pudo subir la foto del insumo", error);
  }
  refrescar();
  redirect(`/panel/inventario/${id}`);
}

export async function editarInsumoAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaEdicion.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await editarInsumo(db, id, {
      ...r.data,
      activo: formData.get("activo") === "on",
    });
    await aplicarFoto(id, r.data.nombre, formData);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Cambios guardados.");
}

export async function ingresoAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaIngreso.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    const { costo, entrada, expira, ...resto } = r.data;
    const entradaEn = entradaDe(entrada);
    await registrarIngreso(
      db,
      {
        insumoId: id,
        ...resto,
        costoCentavos: costo,
        entradaEn,
        expiraEn: expira,
      },
      user.id,
    );
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Ingreso registrado.");
}

export async function ajusteAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaAjuste.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await registrarAjuste(db, { insumoId: id, ...r.data }, user.id);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Ajuste registrado.");
}

export async function mermaAccion(
  id: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  const { user } = await exigirPermiso("inventario:editar");
  const valores = textos(formData);
  const r = esquemaMerma.safeParse(valores);
  if (!r.success) return falloDeValidacion(r.error, valores);
  try {
    await registrarMerma(db, { insumoId: id, ...r.data }, user.id);
  } catch (error) {
    return fallo(error, valores);
  }
  refrescar();
  return exito("Merma registrada.");
}

/** Bota lo que queda de un lote (botón en la lista de lotes). */
export async function bajaLoteAccion(
  loteId: number,
  _p: EstadoAccion,
  formData: FormData,
): Promise<EstadoAccion> {
  idsValidos(loteId);
  const { user } = await exigirPermiso("inventario:editar");
  const motivo = formData.get("motivo") === "danado" ? "danado" : "vencido";
  try {
    await darDeBajaLote(db, loteId, motivo, user.id);
  } catch (error) {
    return fallo(error);
  }
  refrescar();
  return exito("Lote dado de baja.");
}

/** Elimina un insumo (ver eliminarInsumo) y vuelve a la bodega. */
export async function eliminarInsumoAccion(
  id: number,
  _p: EstadoAccion,
  _f: FormData,
): Promise<EstadoAccion> {
  idsValidos(id);
  await exigirPermiso("inventario:editar");
  const { user } = await exigirSesion();
  try {
    await eliminarConDeshacer(db, user.id, { productos: [], insumos: [id] });
  } catch (error) {
    return fallo(error);
  }
  refrescar();
  redirect("/panel/inventario/materia-prima");
}
