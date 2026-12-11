/**
 * Configuración de Better Auth (servidor).
 *
 * - Usuarios y sesiones en nuestra base de Turso, en las tablas usuario,
 *   sesion, cuenta y verificacion.
 * - Solo correo y contraseña. No hay registro público: las cuentas las
 *   crea el administrador (y la semilla, para la demostración).
 * - Roles con el complemento admin: "admin" y "cajero".
 */
import "server-only";
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { admin } from "better-auth/plugins/admin";
import { db } from "@/db";
import {
  cuenta,
  limiteIntentos,
  sesion,
  usuario,
  verificacion,
} from "@/db/esquema";

const enVercel = Boolean(process.env.VERCEL);

export const auth = betterAuth({
  appName: "Rosinelda",
  baseURL: {
    // Dominios desde los que se acepta iniciar sesión: local, producción
    // y las vistas previas de cada rama en Vercel.
    allowedHosts: [
      "localhost:3210",
      "rosinelda-vibethon.vercel.app",
      "rosinelda-vibethon-*.vercel.app",
    ],
    fallback: process.env.BETTER_AUTH_URL,
    protocol: enVercel ? "https" : "auto",
  },
  database: drizzleAdapter(db, {
    provider: "sqlite",
    schema: {
      user: usuario,
      session: sesion,
      account: cuenta,
      verification: verificacion,
      rateLimit: limiteIntentos,
    },
  }),
  emailAndPassword: {
    enabled: true,
    disableSignUp: true,
    minPasswordLength: 10,
  },
  session: {
    // Un turno largo de caja sin que se cierre la sesión.
    expiresIn: 60 * 60 * 12,
    updateAge: 60 * 60,
    // Guarda la sesión firmada en una cookie 5 minutos para no consultar
    // la base en cada página.
    cookieCache: { enabled: true, maxAge: 5 * 60 },
  },
  rateLimit: {
    // Solo en producción: en desarrollo las pruebas inician sesión muchas
    // veces seguidas desde la misma máquina.
    enabled: process.env.NODE_ENV === "production",
    // Compartido entre todas las instancias de Vercel.
    storage: "database",
    // Frena a quien prueba contraseñas: 5 intentos por minuto.
    customRules: { "/sign-in/email": { window: 60, max: 5 } },
  },
  advanced: { trustedProxyHeaders: enVercel },
  plugins: [
    admin({ defaultRole: "cajero", adminRoles: ["admin"] }),
    // Debe ir al final: permite fijar cookies desde Server Actions.
    nextCookies(),
  ],
});

export type SesionAuth = typeof auth.$Infer.Session;
