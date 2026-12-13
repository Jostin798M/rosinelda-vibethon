/**
 * Acceso rápido al sitio público en otra pestaña, sin cerrar sesión. Al
 * pasar el mouse la flecha sale por la esquina y entra otra desde abajo.
 */
export function BotonSitio({
  oscuro = false,
  className = "",
}: {
  /** En la barra oscura del celular. */
  oscuro?: boolean;
  className?: string;
}) {
  const flecha = (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="size-4"
    >
      <path d="M7 17 17 7M9 7h8v8" />
    </svg>
  );
  return (
    <a
      href="/"
      target="_blank"
      rel="noopener"
      title="Abrir el sitio en otra pestaña"
      className={`group/sitio inline-flex h-11 items-center gap-2 rounded-full text-sm font-semibold transition-[translate,box-shadow,background-color] duration-200 motion-safe:hover:-translate-y-0.5 motion-safe:active:translate-y-0 ${
        oscuro
          ? "w-11 justify-center bg-white/10 text-leche hover:bg-white/20"
          : "bg-papel pr-3 pl-4 text-chocolate shadow-[0_0_0_1px_rgb(61_28_12/0.12),inset_0_-2px_0_rgb(61_28_12/0.08)] hover:shadow-[0_0_0_1px_rgb(61_28_12/0.35),0_8px_18px_-10px_rgb(61_28_12/0.5)]"
      } ${className}`}
    >
      <span className={oscuro ? "sr-only" : ""}>Ver sitio</span>
      <span className="sr-only"> (se abre en otra pestaña)</span>
      <span
        className={`relative grid size-6 place-items-center overflow-hidden rounded-full ${oscuro ? "" : "bg-fucsia-700 text-white"}`}
      >
        <span className="transition-transform duration-300 ease-[var(--ease-suave)] motion-safe:group-hover/sitio:translate-x-4 motion-safe:group-hover/sitio:-translate-y-4">
          {flecha}
        </span>
        <span className="absolute -translate-x-4 translate-y-4 transition-transform duration-300 ease-[var(--ease-suave)] motion-safe:group-hover/sitio:translate-x-0 motion-safe:group-hover/sitio:translate-y-0">
          {flecha}
        </span>
      </span>
    </a>
  );
}
