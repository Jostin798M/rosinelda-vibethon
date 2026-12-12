import { useId } from "react";

/**
 * Anillo de texto que gira despacio alrededor del logo: «Caja ·
 * Administración · Turno · Desde 1988 · Ibarra». Va dentro de un
 * contenedor relativo del tamaño del logo y lo sobrepasa un 17 %.
 */
export function AnilloTexto({ className = "" }: { className?: string }) {
  const id = useId();
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 200 200"
      className={`absolute -inset-[17%] animate-[girar_60s_linear_infinite] ${className}`}
    >
      <defs>
        <path
          id={id}
          d="M100,100 m-88,0 a88,88 0 1,1 176,0 a88,88 0 1,1 -176,0"
        />
      </defs>
      <text
        fill="currentColor"
        fontSize="9.5"
        fontWeight="600"
        letterSpacing="1.5"
      >
        <textPath href={`#${id}`} textLength="550" lengthAdjust="spacing">
          CAJA · ADMINISTRACIÓN · TURNO · DESDE 1988 · IBARRA ·
        </textPath>
      </text>
    </svg>
  );
}
