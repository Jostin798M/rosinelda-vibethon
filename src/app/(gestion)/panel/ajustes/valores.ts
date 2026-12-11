import { obtenerAjustes } from "@/datos/ajustes";
import { db } from "@/db";
import { formatearPorcentaje } from "@/lib/dinero";

/** Los ajustes como texto, para los formularios (el IVA como porcentaje). */
export async function valoresDeAjustes(): Promise<Record<string, string>> {
  const a = await obtenerAjustes(db);
  return {
    nombre: a.nombre,
    eslogan: a.eslogan ?? "",
    direccion: a.direccion,
    referencia: a.referencia ?? "",
    ciudad: a.ciudad,
    telefono: a.telefono ?? "",
    whatsapp: a.whatsapp ?? "",
    correo: a.correo ?? "",
    horario: a.horario ?? "",
    mapaConsulta: a.mapaConsulta ?? "",
    latitud: a.latitud?.toString() ?? "",
    longitud: a.longitud?.toString() ?? "",
    facebookUrl: a.facebookUrl ?? "",
    instagramUrl: a.instagramUrl ?? "",
    tiktokUrl: a.tiktokUrl ?? "",
    iva: formatearPorcentaje(a.ivaBp).replace(/\s*%$/, ""),
    razonSocial: a.razonSocial,
    ruc: a.ruc,
    establecimiento: a.establecimiento,
    puntoEmision: a.puntoEmision,
  };
}
