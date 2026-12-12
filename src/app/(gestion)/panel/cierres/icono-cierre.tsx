/**
 * Ícono del estado de una caja en Cierres: abierta (el cajón afuera),
 * cerrada que cuadró, que sobró, que faltó, o que espera revisión.
 */
export type EstadoIcono = "abierta" | "cuadro" | "sobro" | "falto" | "revisar";

const ESTILO: Record<EstadoIcono, string> = {
  abierta: "bg-verde/15 text-verde",
  cuadro: "bg-crema-300 text-chocolate-600",
  sobro: "bg-amarillo/30 text-chocolate",
  falto: "bg-fucsia-50 text-fucsia-700",
  revisar: "bg-amarillo text-chocolate",
};

const TRAZOS: Record<EstadoIcono, React.ReactNode> = {
  // Caja registradora con el cajón abierto.
  abierta: (
    <>
      <path d="M5 11V6.5a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1V11" />
      <path d="M3.5 11h17v4h-17Z" />
      <path d="M2.5 15h19l-1.5 4.5h-16Z" />
      <path d="M9 8.5h6" />
    </>
  ),
  // Caja cerrada con un visto.
  cuadro: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </>
  ),
  sobro: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M12 8.5v7M8.5 12h7" />
    </>
  ),
  falto: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="M8.5 12h7" />
    </>
  ),
  // Lupa sobre la caja: espera revisión.
  revisar: (
    <>
      <path d="M13 18.5H5.5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2V11" />
      <circle cx="17" cy="16" r="2.8" />
      <path d="m19.1 18.1 1.9 1.9" />
    </>
  ),
};

export function IconoCierre({ estado }: { estado: EstadoIcono }) {
  return (
    <span
      aria-hidden="true"
      className={`grid size-11 shrink-0 place-items-center rounded-2xl ${ESTILO[estado]}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth={1.7}
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-6"
      >
        {TRAZOS[estado]}
      </svg>
    </span>
  );
}
