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
import { adminAc, userAc } from "better-auth/plugins/admin/access";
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
      // Solo las del equipo propio: cualquiera puede crear en Vercel un
      // proyecto «rosinelda-vibethon-algo», pero no con este sufijo.
      "rosinelda-vibethon-*-josmocobos.vercel.app",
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
    // Sin caché de sesión en la cookie: si administración desactiva a
    // alguien o le cambia el rol, aplica en la siguiente página y no
    // hasta 5 minutos después. Cuesta una consulta corta por petición.
    cookieCache: { enabled: false },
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
    admin({
      defaultRole: "cajero",
      adminRoles: ["admin"],
      // Los roles de la app: el admin gestiona usuarios; el cajero no.
      roles: { admin: adminAc, cajero: userAc },
    }),
    // Debe ir al final: permite fijar cookies desde Server Actions.
    nextCookies(),
  ],
});

export type SesionAuth = typeof auth.$Infer.Session;
