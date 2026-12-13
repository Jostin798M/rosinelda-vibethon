/**
 * Tablas que usa Better Auth (usuarios, sesiones, credenciales).
 *
 * Los nombres de las propiedades (name, email, userId…) los exige la
 * librería; en la base las tablas se llaman en español. El rol lo agrega
 * el complemento «admin» de Better Auth: "admin" o "cajero".
 */
import { index, integer, sqliteTable, text } from "drizzle-orm/sqlite-core";
import { fecha, soloValores } from "./comun";

export const ROLES = ["admin", "cajero"] as const;
export type Rol = (typeof ROLES)[number];

export const usuario = sqliteTable(
  "usuario",
  {
    id: text().primaryKey(),
    name: text().notNull(),
    email: text().notNull().unique(),
    emailVerified: integer({ mode: "boolean" }).notNull().default(false),
    image: text(),
    role: text({ enum: ROLES }).notNull().default("cajero"),
    banned: integer({ mode: "boolean" }).default(false),
    banReason: text(),
    banExpires: integer({ mode: "timestamp_ms" }),
    /**
     * Eliminado desde Usuarios: no entra, no sale en la lista y su correo
     * queda libre; las ventas y cierres que lo nombran siguen igual.
     */
    eliminadoEn: integer({ mode: "timestamp_ms" }),
    createdAt: fecha().notNull(),
    updatedAt: fecha()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [soloValores("usuario_rol_valido", t.role, ROLES)],
);

export const sesion = sqliteTable(
  "sesion",
  {
    id: text().primaryKey(),
    expiresAt: integer({ mode: "timestamp_ms" }).notNull(),
    token: text().notNull().unique(),
    ipAddress: text(),
    userAgent: text(),
    userId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    impersonatedBy: text(),
    createdAt: fecha().notNull(),
    updatedAt: fecha()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("sesion_usuario_idx").on(t.userId)],
);

export const cuenta = sqliteTable(
  "cuenta",
  {
    id: text().primaryKey(),
    accountId: text().notNull(),
    providerId: text().notNull(),
    userId: text()
      .notNull()
      .references(() => usuario.id, { onDelete: "cascade" }),
    accessToken: text(),
    refreshToken: text(),
    idToken: text(),
    accessTokenExpiresAt: integer({ mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer({ mode: "timestamp_ms" }),
    scope: text(),
    /** Hash de la contraseña (nunca la contraseña en texto plano). */
    password: text(),
    createdAt: fecha().notNull(),
    updatedAt: fecha()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("cuenta_usuario_idx").on(t.userId)],
);

export const verificacion = sqliteTable(
  "verificacion",
  {
    id: text().primaryKey(),
    identifier: text().notNull(),
    value: text().notNull(),
    expiresAt: integer({ mode: "timestamp_ms" }).notNull(),
    createdAt: fecha().notNull(),
    updatedAt: fecha()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index("verificacion_identificador_idx").on(t.identifier)],
);

/**
 * Intentos recientes por IP y ruta, para el límite de inicios de sesión.
 * Se guarda en la base (no en memoria) porque en Vercel cada instancia
 * tiene su propia memoria y el límite se podría esquivar.
 */
export const limiteIntentos = sqliteTable("limite_intentos", {
  id: text().primaryKey(),
  key: text().notNull().unique(),
  count: integer().notNull(),
  lastRequest: integer().notNull(),
});
