"use client";
/** Cliente de Better Auth para el navegador (iniciar y cerrar sesión). */
import { adminClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";

export const authCliente = createAuthClient({ plugins: [adminClient()] });
