/**
 * Datos del local y configuración: dirección, contacto, redes, mapa,
 * tarifa de IVA y datos de facturación. Es una sola fila (id = 1) que el
 * administrador edita; el sitio público y las facturas la leen de aquí,
 * así nada queda escrito a mano en el código.
 */
import { eq } from "drizzle-orm";
import { z } from "zod";
import type { DbOTx } from "@/db/conexion";
import { ajusteLocal } from "@/db/esquema";
import { ErrorDinero, porcentajeABp } from "@/lib/dinero";
import { ErrorDeNegocio } from "./errores";

const textoOpcional = z
  .string()
  .trim()
  .transform((v) => v || null);

const enlaceOpcional = (red: string) =>
  z
    .string()
    .trim()
    .refine(
      (v) => v === "" || /^https:\/\/[^\s]+\.[^\s]+$/.test(v),
      `El enlace de ${red} debe empezar con https://`,
    )
    .transform((v) => v || null);

const coordenada = (min: number, max: number, nombre: string) =>
  z
    .string()
    .trim()
    .transform((v, ctx) => {
      if (v === "") return null;
      const n = Number(v.replace(",", "."));
      if (!Number.isFinite(n) || n < min || n > max) {
        ctx.addIssue({
          code: "custom",
          message: `La ${nombre} debe estar entre ${min} y ${max}.`,
        });
        return z.NEVER;
      }
      return n;
    });

/** Valida el formulario de ajustes. Todos los campos llegan como texto. */
export const esquemaAjustes = z.object({
  nombre: z.string().trim().min(1, "Escribe el nombre del local."),
  eslogan: textoOpcional,
  direccion: z.string().trim().min(1, "Escribe la dirección."),
  referencia: textoOpcional,
  ciudad: z.string().trim().min(1, "Escribe la ciudad."),
  telefono: textoOpcional,
  whatsapp: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s+()-]/g, ""))
    .refine(
      (v) => v === "" || /^\d{9,15}$/.test(v),
      "El WhatsApp debe tener solo números, con código de país (593…).",
    )
    .transform((v) => v || null),
  correo: z
    .string()
    .trim()
    .refine(
      (v) => v === "" || z.email().safeParse(v).success,
      "El correo no es válido.",
    )
    .transform((v) => v || null),
  horario: textoOpcional,
  mapaConsulta: textoOpcional,
  latitud: coordenada(-90, 90, "latitud"),
  longitud: coordenada(-180, 180, "longitud"),
  facebookUrl: enlaceOpcional("Facebook"),
  instagramUrl: enlaceOpcional("Instagram"),
  tiktokUrl: enlaceOpcional("TikTok"),
  iva: z
    .string()
    .trim()
    .transform((v, ctx) => {
      try {
        const bp = porcentajeABp(v);
        if (bp > 10000) throw new ErrorDinero("");
        return bp;
      } catch {
        ctx.addIssue({
          code: "custom",
          message:
            "El IVA debe ser un porcentaje entre 0 y 100 (por ejemplo 15).",
        });
        return z.NEVER;
      }
    }),
  razonSocial: z.string().trim().min(1, "Escribe la razón social."),
  ruc: z
    .string()
    .trim()
    .regex(/^\d{10}001$/, "El RUC tiene 13 dígitos y termina en 001."),
  establecimiento: z
    .string()
    .trim()
    .regex(/^\d{3}$/, "El establecimiento son 3 dígitos (por ejemplo 001)."),
  puntoEmision: z
    .string()
    .trim()
    .regex(/^\d{3}$/, "El punto de emisión son 3 dígitos (por ejemplo 001)."),
});

export type DatosAjustes = z.output<typeof esquemaAjustes>;

/** Qué campos guarda cada sección de Ajustes (cada una por separado). */
export const CAMPOS_POR_SECCION = {
  local: {
    nombre: true,
    eslogan: true,
    direccion: true,
    referencia: true,
    ciudad: true,
    horario: true,
    mapaConsulta: true,
    latitud: true,
    longitud: true,
  },
  contacto: {
    telefono: true,
    whatsapp: true,
    correo: true,
    facebookUrl: true,
    instagramUrl: true,
    tiktokUrl: true,
  },
  impuestos: {
    iva: true,
    razonSocial: true,
    ruc: true,
    establecimiento: true,
    puntoEmision: true,
  },
} as const;

export type SeccionFormulario = keyof typeof CAMPOS_POR_SECCION;

export function esquemaDeSeccion(seccion: SeccionFormulario) {
  return esquemaAjustes.pick(CAMPOS_POR_SECCION[seccion]);
}

export async function obtenerAjustes(db: DbOTx) {
  const fila = await db.query.ajusteLocal.findFirst({
    where: eq(ajusteLocal.id, 1),
  });
  if (!fila)
    throw new ErrorDeNegocio(
      "Faltan los ajustes del local. Ejecuta la semilla (pnpm db:semilla).",
    );
  return fila;
}

/** Guarda los campos que lleguen (una sección o todos). */
export async function guardarAjustes(db: DbOTx, datos: Partial<DatosAjustes>) {
  const { iva, ...resto } = datos;
  await db
    .update(ajusteLocal)
    .set({ ...resto, ...(iva !== undefined ? { ivaBp: iva } : {}) })
    .where(eq(ajusteLocal.id, 1));
}
