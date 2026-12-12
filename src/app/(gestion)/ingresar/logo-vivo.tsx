"use client";

import { useEffect, useState } from "react";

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
      {/* Anillo de texto que gira despacio alrededor del logo. */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="absolute -inset-[17%] animate-[girar_60s_linear_infinite] text-leche/55"
      >
        <defs>
          <path
            id="anillo-ingreso"
            d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"
          />
        </defs>
        <text
          fill="currentColor"
          fontSize="9.5"
          fontWeight="600"
          letterSpacing="1.5"
        >
          <textPath
            href="#anillo-ingreso"
            textLength="550"
            lengthAdjust="spacing"
          >
            CAJA · ADMINISTRACIÓN · TURNO · DESDE 1988 · IBARRA ·
          </textPath>
        </text>
      </svg>
      <div
        key={estado.n}
        className={`relative size-full rounded-full shadow-[0_30px_60px_-20px_rgb(0_0_0/0.55)] ${ANIMACION[estado.tipo]}`}
      >
        {children}
      </div>
    </div>
  );
}
