/**
 * Avisos para administración: cosas que pasaron y que alguien con
 * permiso debe revisar (por ejemplo, una caja que cerró sin cuadrar).
 * Se guardan en la base, así llegan aunque el administrador no esté
 * conectado en ese momento, y quedan hasta que alguien los marca vistos.
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { usuario } from "./auth";
import { turnoCaja } from "./cajas";
import { producto } from "./catalogo";
import { fecha, soloValores } from "./comun";

/**
 * - descuadre: una caja cerró sin cuadrar;
 * - reposicion: desde la caja piden que se reponga un producto agotado o
 *   por agotarse (o lo que lleva);
 * - quitado: alguien quitó de una cuenta de mesa algo que ya se había
 *   pedido a preparación (así no se pierde sin que nadie lo sepa).
 */
export const TIPOS_AVISO = ["descuadre", "reposicion", "quitado"] as const;
export type TipoAviso = (typeof TIPOS_AVISO)[number];

export const aviso = sqliteTable(
  "aviso",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    tipo: text({ enum: TIPOS_AVISO }).notNull(),
    /** Frase corta: «Caja 2 cerró con $1,50 de menos». */
    titulo: text().notNull(),
    /** Quién, cuándo y qué escribió. */
    detalle: text(),
    /** A dónde lleva el aviso dentro del panel. */
    enlace: text(),
    /** Descuadre: lo contado menos lo esperado (negativo si falta). */
    diferenciaCentavos: integer(),
    turnoId: integer().references(() => turnoCaja.id, { onDelete: "cascade" }),
    /** Reposición: el producto que piden. */
    productoId: integer().references(() => producto.id, {
      onDelete: "cascade",
    }),
    /** Reposición: cuántas veces lo pidieron mientras seguía sin ver. */
    veces: integer().notNull().default(1),
    creadoEn: fecha().notNull(),
    vistoEn: integer({ mode: "timestamp_ms" }),
    vistoPor: text().references(() => usuario.id, { onDelete: "set null" }),
  },
  (t) => [
    index("aviso_pendiente_idx").on(t.vistoEn, t.creadoEn),
    soloValores("aviso_tipo_valido", t.tipo, TIPOS_AVISO),
  ],
);

/**
 * Teléfonos y computadores donde una persona pidió recibir los avisos
 * como notificación (Web Push), aunque no tenga el panel abierto. Cada
 * navegador da su propia dirección (endpoint) y sus claves.
 */
export const suscripcionPush = sqliteTable(
  "suscripcion_push",
  {
    id: integer().primaryKey({ autoIncrement: true }),
    usuarioId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    endpoint: text().notNull().unique(),
    p256dh: text().notNull(),
    auth: text().notNull(),
    creadoEn: fecha().notNull(),
  },
  (t) => [index("suscripcion_push_usuario_idx").on(t.usuarioId)],
);
