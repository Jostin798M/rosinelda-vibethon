"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { authCliente } from "@/lib/auth-cliente";

/** Mensajes claros en español para cada error que puede devolver el servidor. */
function mensajeDeError(codigo?: string, estado?: number) {
  if (estado === 429)
    return "Demasiados intentos seguidos. Espera un minuto y vuelve a probar.";
  if (codigo === "INVALID_EMAIL_OR_PASSWORD")
    return "El correo o la contraseña no son correctos.";
  if (codigo === "BANNED_USER")
    return "Esta cuenta está desactivada. Habla con administración.";
  return "No pudimos iniciar sesión. Revisa tu conexión e intenta de nuevo.";
}

/** Solo se vuelve a rutas del panel, nunca a otro sitio (evita redirecciones abiertas). */
function destinoSeguro(desde: string | null) {
  return desde?.startsWith("/panel") && !desde.startsWith("//")
    ? desde
    : "/panel";
}

export function FormularioIngreso() {
  const router = useRouter();
  const desde = useSearchParams().get("desde");
  const [mostrar, setMostrar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Cambia en cada error para que la animación de «sacudir» se repita.
  const [intento, setIntento] = useState(0);

  async function ingresar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = new FormData(evento.currentTarget);
    setEnviando(true);
    setError(null);
    const { error } = await authCliente.signIn.email({
      email: String(datos.get("correo")).trim(),
      password: String(datos.get("contrasena")),
    });
    if (error) {
      setError(mensajeDeError(error.code, error.status));
      setIntento((n) => n + 1);
      setEnviando(false);
      return;
    }
    router.replace(destinoSeguro(desde));
    router.refresh();
  }

  return (
    <form onSubmit={ingresar} className="space-y-5" noValidate={false}>
      <div className="space-y-1.5">
        <label htmlFor="correo" className="block text-sm font-semibold">
          Correo
        </label>
        <input
          id="correo"
          name="correo"
          type="email"
          inputMode="email"
          autoComplete="username"
          required
          className="h-12 w-full rounded-xl border border-chocolate/20 bg-white px-4 text-base transition-colors outline-none focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20"
        />
      </div>

      <div className="space-y-1.5">
        <div className="flex items-baseline justify-between">
          <label htmlFor="contrasena" className="block text-sm font-semibold">
            Contraseña
          </label>
          <button
            type="button"
            onClick={() => setMostrar((m) => !m)}
            className="text-sm text-chocolate-600 hover:text-fucsia-700"
            aria-controls="contrasena"
          >
            {mostrar ? "Ocultar" : "Mostrar"}
          </button>
        </div>
        <input
          id="contrasena"
          name="contrasena"
          type={mostrar ? "text" : "password"}
          autoComplete="current-password"
          required
          className="h-12 w-full rounded-xl border border-chocolate/20 bg-white px-4 text-base transition-colors outline-none focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20"
        />
      </div>

      {error && (
        <p
          key={intento}
          role="alert"
          className="animate-[sacudir_0.4s_var(--ease-suave)] rounded-xl bg-fucsia-50 px-4 py-3 text-sm text-fucsia-700"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={enviando}
        className="h-12 w-full rounded-full bg-fucsia-700 font-semibold text-white transition-[transform,background-color] hover:bg-fucsia active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
