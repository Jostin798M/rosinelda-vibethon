"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState, useTransition } from "react";
import { AVANZAR } from "@/components/movimiento/tipos";
import { authCliente } from "@/lib/auth-cliente";
import { avisarAlLogo } from "./logo-vivo";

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
  // Esperando la respuesta del servidor.
  const [enviando, setEnviando] = useState(false);
  // Cambiando de página. Termina sola cuando el panel carga, así que el
  // botón no se queda en «Entrando…» si Next conserva esta pantalla en
  // segundo plano y luego se vuelve a ella (por ejemplo, al cerrar sesión).
  const [navegando, iniciarNavegacion] = useTransition();
  const ocupado = enviando || navegando;
  const [error, setError] = useState<string | null>(null);
  // Cambia en cada error para que la animación de «sacudir» se repita.
  const [intento, setIntento] = useState(0);

  async function ingresar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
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
      avisarAlLogo("error");
      return;
    }
    avisarAlLogo("entrando");
    // La contraseña no se queda escrita en la pantalla guardada.
    formulario.reset();
    setEnviando(false);
    iniciarNavegacion(() => {
      router.replace(destinoSeguro(desde), { transitionTypes: AVANZAR });
      router.refresh();
    });
  }

  return (
    <form onSubmit={ingresar} method="post" className="space-y-5">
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
          className="h-12 w-full rounded-xl border border-chocolate/20 bg-papel px-4 text-base transition-colors outline-none focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20"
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
          className="h-12 w-full rounded-xl border border-chocolate/20 bg-papel px-4 text-base transition-colors outline-none focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20"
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
        disabled={ocupado}
        className="h-12 w-full rounded-full bg-fucsia-700 font-semibold text-white transition-[transform,background-color] hover:bg-fucsia active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
      >
        {ocupado ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
