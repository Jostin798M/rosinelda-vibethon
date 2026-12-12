"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { AVANZAR } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { Avatar } from "@/components/usuarios/avatar";
import { authCliente } from "@/lib/auth-cliente";
import { CargaPanel, salirAlPanel } from "./carga-panel";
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

/*
 * Cuentas que ya entraron en este dispositivo (la caja suele ser
 * compartida): se guarda solo correo, nombre y dibujo de perfil, nunca la
 * contraseña. Tocar una llena el correo y salta a la contraseña.
 */
type Cuenta = { correo: string; nombre: string; avatar: string | null };
const CLAVE_CUENTAS = "rosinelda:cuentas";
const MAXIMO_CUENTAS = 4;

function leerCuentas(): Cuenta[] {
  try {
    const lista = JSON.parse(localStorage.getItem(CLAVE_CUENTAS) ?? "[]");
    return Array.isArray(lista) ? lista.slice(0, MAXIMO_CUENTAS) : [];
  } catch {
    return [];
  }
}
function guardarCuentas(cuentas: Cuenta[]) {
  try {
    localStorage.setItem(CLAVE_CUENTAS, JSON.stringify(cuentas));
  } catch {
    // Modo privado o almacenamiento lleno: simplemente no se recuerda.
  }
}

const primerNombre = (nombre: string) => nombre.split(" ")[0];

const claseCampo =
  "peer h-14 w-full rounded-2xl border border-chocolate/15 bg-crema/60 pl-12 text-base transition-[border-color,box-shadow,background-color] outline-none placeholder:text-chocolate-600/50 hover:border-chocolate/30 focus:border-fucsia-700 focus:bg-papel focus:ring-4 focus:ring-fucsia/15";
const claseIcono =
  "pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-chocolate-600/70 transition-colors peer-focus:text-fucsia-700";

export function FormularioIngreso({ logo }: { logo: string }) {
  const router = useRouter();
  const desde = useSearchParams().get("desde");
  const correo = useRef<HTMLInputElement>(null);
  const contrasena = useRef<HTMLInputElement>(null);
  const [mostrar, setMostrar] = useState(false);
  const [mayusculas, setMayusculas] = useState(false);
  const [cuentas, setCuentas] = useState<Cuenta[]>([]);
  const [elegida, setElegida] = useState<string | null>(null);
  // Esperando la respuesta del servidor.
  const [enviando, setEnviando] = useState(false);
  // Cambiando de página. Termina sola cuando el panel carga, así que el
  // botón no se queda en «Entrando…» si Next conserva esta pantalla en
  // segundo plano y luego se vuelve a ella (por ejemplo, al cerrar sesión).
  const [navegando, iniciarNavegacion] = useTransition();
  const [saludo, setSaludo] = useState<string | null>(null);
  // Pantalla de chocolate al entrar: se muestra un momento mínimo y luego
  // mientras el panel carga (navegando). Al volver a esta pantalla (cerrar
  // sesión) las dos están en falso y no aparece.
  const [esperando, setEsperando] = useState(false);
  const capaPanel = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  // Cambia en cada error para que la animación de «sacudir» se repita.
  const [intento, setIntento] = useState(0);

  // Se leen en el navegador, después de mostrar la página.
  useEffect(() => setCuentas(leerCuentas()), []);

  function elegir(cuenta: Cuenta) {
    if (correo.current) correo.current.value = cuenta.correo;
    setElegida(cuenta.correo);
    setError(null);
    contrasena.current?.focus();
  }

  function olvidar(cuenta: Cuenta) {
    const resto = cuentas.filter((c) => c.correo !== cuenta.correo);
    setCuentas(resto);
    guardarCuentas(resto);
    if (elegida === cuenta.correo) {
      setElegida(null);
      if (correo.current) correo.current.value = "";
    }
  }

  async function ingresar(evento: React.FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const formulario = evento.currentTarget;
    const datos = new FormData(formulario);
    const email = String(datos.get("correo")).trim();
    setEnviando(true);
    setError(null);
    const { data, error } = await authCliente.signIn.email({
      email,
      password: String(datos.get("contrasena")),
    });
    if (error) {
      setError(mensajeDeError(error.code, error.status));
      setIntento((n) => n + 1);
      setEnviando(false);
      avisarAlLogo("error");
      return;
    }
    const usuario = data?.user;
    if (usuario) {
      const cuenta: Cuenta = {
        correo: email.toLowerCase(),
        nombre: usuario.name,
        avatar: usuario.image ?? null,
      };
      guardarCuentas(
        [
          cuenta,
          ...leerCuentas().filter((c) => c.correo !== cuenta.correo),
        ].slice(0, MAXIMO_CUENTAS),
      );
      setSaludo(primerNombre(usuario.name));
    }
    // La contraseña no se queda escrita en la pantalla guardada.
    formulario.reset();
    setMostrar(false);
    setEnviando(false);
    setEsperando(true);
    // Un momento para ver el saludo; el panel se va pidiendo mientras.
    router.prefetch(destinoSeguro(desde));
    await new Promise((r) => setTimeout(r, 1900));
    salirAlPanel(capaPanel.current);
    iniciarNavegacion(() => {
      router.replace(destinoSeguro(desde), { transitionTypes: AVANZAR });
      router.refresh();
    });
    setEsperando(false);
  }

  const textoBoton = enviando
    ? "Revisando…"
    : navegando
      ? "Entrando…"
      : "Entrar";

  return (
    <>
      {(esperando || navegando) && saludo && (
        <CargaPanel ref={capaPanel} logo={logo} nombre={saludo} />
      )}
      <form onSubmit={ingresar} method="post" className="space-y-5">
        {cuentas.length > 0 && (
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">
              ¿Quién entra?
            </legend>
            <ul className="flex flex-wrap gap-2">
              {cuentas.map((c) => {
                const activa = elegida === c.correo;
                return (
                  <li key={c.correo} className="group/cuenta relative">
                    <button
                      type="button"
                      onClick={() => elegir(c)}
                      aria-pressed={activa}
                      aria-label={`Usar la cuenta de ${c.nombre}`}
                      title={c.correo}
                      className={`flex items-center gap-2 rounded-full border py-1 pr-4 pl-1 text-sm font-semibold transition-[border-color,background-color,translate] active:scale-[0.97] ${
                        activa
                          ? "border-fucsia-700 bg-fucsia-50 text-fucsia-700"
                          : "border-chocolate/15 hover:-translate-y-0.5 hover:border-chocolate/35"
                      }`}
                    >
                      <Avatar
                        avatar={c.avatar}
                        nombre={c.nombre}
                        className="size-8 text-xs"
                      />
                      {primerNombre(c.nombre)}
                    </button>
                    <button
                      type="button"
                      onClick={() => olvidar(c)}
                      aria-label={`Olvidar a ${c.nombre} en este dispositivo`}
                      title="Olvidar en este dispositivo"
                      className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-rojo text-white opacity-0 shadow-sm ring-2 ring-papel transition-[opacity,scale] group-hover/cuenta:opacity-100 hover:scale-110 focus-visible:opacity-100 [@media(hover:none)]:opacity-100"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 12 12"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="size-2.5"
                      >
                        <path d="M3 3l6 6M9 3l-6 6" />
                      </svg>
                    </button>
                  </li>
                );
              })}
            </ul>
          </fieldset>
        )}

        <div className="space-y-1.5">
          <label htmlFor="correo" className="block text-sm font-semibold">
            Correo
          </label>
          <div className="relative">
            <input
              ref={correo}
              id="correo"
              name="correo"
              type="email"
              inputMode="email"
              autoComplete="username"
              placeholder="tu-nombre@rosinelda.test"
              required
              onInput={() => setElegida(null)}
              className={`${claseCampo} pr-4`}
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={claseIcono}
            >
              <rect x="3" y="5" width="18" height="14" rx="3" />
              <path d="m4 7 8 6 8-6" />
            </svg>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="contrasena" className="block text-sm font-semibold">
            Contraseña
          </label>
          <div className="relative">
            <input
              ref={contrasena}
              id="contrasena"
              name="contrasena"
              type={mostrar ? "text" : "password"}
              autoComplete="current-password"
              required
              onKeyDown={(e) => setMayusculas(e.getModifierState("CapsLock"))}
              onKeyUp={(e) => setMayusculas(e.getModifierState("CapsLock"))}
              onBlur={() => setMayusculas(false)}
              aria-describedby={mayusculas ? "aviso-mayusculas" : undefined}
              className={`${claseCampo} pr-14`}
            />
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className={claseIcono}
            >
              <rect x="4.5" y="10.5" width="15" height="10" rx="2.5" />
              <path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" />
            </svg>
            <button
              type="button"
              onClick={() => setMostrar((m) => !m)}
              aria-controls="contrasena"
              aria-label={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
              title={mostrar ? "Ocultar contraseña" : "Mostrar contraseña"}
              className="absolute top-1/2 right-2 grid size-10 -translate-y-1/2 place-items-center rounded-xl text-chocolate-600 transition-colors hover:bg-chocolate/5 hover:text-fucsia-700"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5"
              >
                <path d="M2.5 12s3.5-6.5 9.5-6.5 9.5 6.5 9.5 6.5-3.5 6.5-9.5 6.5S2.5 12 2.5 12Z" />
                <circle cx="12" cy="12" r="2.8" />
                {mostrar && <path d="M4 20 20 4" />}
              </svg>
            </button>
          </div>
          {mayusculas && (
            <p
              id="aviso-mayusculas"
              className="flex animate-[aparecer_250ms_var(--ease-suave)_both] items-center gap-1.5 text-sm font-semibold text-fucsia-700"
            >
              <Flecha direccion="arriba" />
              Tienes las mayúsculas activadas.
            </p>
          )}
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
          disabled={enviando || navegando}
          className="group flex h-14 w-full items-center justify-center gap-2 rounded-full bg-fucsia-700 font-semibold text-white shadow-[0_10px_24px_-12px_rgb(194_20_96/0.7)] transition-[transform,background-color,box-shadow] hover:bg-fucsia hover:shadow-[0_14px_28px_-12px_rgb(194_20_96/0.75)] active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
        >
          <span
            key={textoBoton}
            className="animate-[aparecer_200ms_ease-out_both]"
          >
            {textoBoton}
          </span>
          {textoBoton === "Entrar" && (
            <Flecha className="transition-transform group-hover:translate-x-1" />
          )}
        </button>
      </form>
    </>
  );
}
