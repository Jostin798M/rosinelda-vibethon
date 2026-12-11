/**
 * Barra de nivel de stock. Llena = 3 veces el mínimo o más.
 * Fucsia si está en el mínimo o por debajo, amarillo si se acerca
 * (hasta el doble) y verde si está bien.
 */
export function estadoStock(actual: number, minimo: number) {
  if (actual <= minimo) return "bajo" as const;
  if (actual <= minimo * 2) return "atento" as const;
  return "bien" as const;
}

const COLOR = {
  bajo: "bg-fucsia-700",
  atento: "bg-amarillo",
  bien: "bg-verde",
};

export function Nivel({ actual, minimo }: { actual: number; minimo: number }) {
  const lleno =
    minimo > 0 ? Math.min(actual / (minimo * 3), 1) : actual > 0 ? 1 : 0;
  return (
    <span
      aria-hidden
      className="block h-1.5 w-full overflow-hidden rounded-full bg-chocolate/10"
    >
      <span
        className={`block h-full origin-left rounded-full ${COLOR[estadoStock(actual, minimo)]} animate-[crecer_0.9s_var(--ease-suave)_both]`}
        style={{ width: `${Math.max(lleno * 100, actual > 0 ? 4 : 0)}%` }}
      />
    </span>
  );
}
