/**
 * Flechas dibujadas (no caracteres de texto): se ven igual en cualquier
 * equipo y fuente, toman el color del texto y miden lo que la letra.
 * Son decorativas: el texto de al lado dice a dónde lleva.
 */
const TRAZOS = {
  izquierda: "M19 12H5m0 0 6-6m-6 6 6 6",
  derecha: "M5 12h14m0 0-6-6m6 6-6 6",
  arriba: "M12 19V5m0 0-6 6m6-6 6 6",
  abajo: "M12 5v14m0 0-6-6m6 6 6-6",
  intercambio: "M4 8h15m0 0-4-4m4 4-4 4M20 16H5m0 0 4-4m-4 4 4 4",
} as const;

export type DireccionFlecha = keyof typeof TRAZOS;

export function Flecha({
  direccion = "derecha",
  className = "",
}: {
  direccion?: DireccionFlecha;
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`inline-block size-[1.1em] shrink-0 align-[-0.2em] ${className}`}
    >
      <path d={TRAZOS[direccion]} />
    </svg>
  );
}
