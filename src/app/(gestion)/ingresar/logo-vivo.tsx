"use client";

import { useEffect, useState } from "react";
import { AnilloTexto } from "./anillo";

/** Lo que el formulario le avisa al logo. */
export type EventoIngreso = "error" | "entrando";
export const EVENTO_INGRESO = "rosinelda:ingreso";

/** Avisa al logo de la pantalla de ingreso (lo llama el formulario). */
export function avisarAlLogo(evento: EventoIngreso) {
  window.dispatchEvent(new CustomEvent(EVENTO_INGRESO, { detail: evento }));
}

const ANIMACION: Record<EventoIngreso | "llega", string> = {
  llega: "animate-[logo-llega_900ms_var(--ease-rebote)_both]",
  error: "animate-[sacudir_450ms_ease-in-out]",
  entrando: "animate-[logo-celebra_700ms_var(--ease-rebote)]",
};

/**
 * El logo de Rosinelda como protagonista del ingreso: llega cayendo con
 * un rebote, lo rodea un anillo de texto que gira despacio y reacciona al
 * formulario (se sacude si la contraseña está mal, salta al entrar).
 */
export function LogoVivo({ children }: { children: React.ReactNode }) {
  const [estado, setEstado] = useState<{
    tipo: keyof typeof ANIMACION;
    n: number;
  }>({ tipo: "llega", n: 0 });

  useEffect(() => {
    const alAvisar = (e: Event) => {
      const tipo = (e as CustomEvent<EventoIngreso>).detail;
      setEstado((s) => ({ tipo, n: s.n + 1 }));
    };
    window.addEventListener(EVENTO_INGRESO, alAvisar);
    return () => window.removeEventListener(EVENTO_INGRESO, alAvisar);
  }, []);

  return (
    <div className="relative grid size-32 shrink-0 place-items-center min-[400px]:size-40 sm:size-48 lg:size-[min(20rem,38vh)] 2xl:size-[min(26rem,40vh)]">
      <AnilloTexto className="text-leche/55" />
      <div
        key={estado.n}
        id="logo-ingreso"
        className={`relative size-full rounded-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)] ${ANIMACION[estado.tipo]}`}
      >
        {children}
      </div>
    </div>
  );
}
