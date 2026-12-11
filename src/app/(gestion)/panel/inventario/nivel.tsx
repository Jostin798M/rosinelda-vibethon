/**
 * Barra de nivel de stock.
 *
 * - Con capacidad: llena = bodega llena. Una marca vertical señala el
 *   mínimo, para ver de un vistazo cuánto falta para la alerta.
 * - Sin capacidad: llena = 3 veces el mínimo.
 *
 * Fucsia si está en el mínimo o por debajo, amarillo si se acerca (hasta
 * el doble) y verde si está bien.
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

export function Nivel({
  actual,
  minimo,
  capacidad = null,
  grueso = false,
}: {
  actual: number;
  minimo: number;
  capacidad?: number | null;
  grueso?: boolean;
}) {
  const tope = capacidad ?? (minimo > 0 ? minimo * 3 : Math.max(actual, 1));
  const lleno = Math.min(actual / tope, 1);
  const marca =
    capacidad && minimo > 0 ? Math.min(minimo / capacidad, 1) : null;
  return (
    <span
      aria-hidden
      className={`relative block w-full rounded-full bg-chocolate/10 ${grueso ? "h-2.5" : "h-1.5"}`}
    >
      <span
        className={`block h-full origin-left rounded-full ${COLOR[estadoStock(actual, minimo)]} animate-[crecer_0.9s_var(--ease-suave)_both]`}
        style={{ width: `${Math.max(lleno * 100, actual > 0 ? 3 : 0)}%` }}
      />
      {marca !== null && (
        <span
          className="absolute -inset-y-1 w-0.5 rounded-full bg-chocolate/50"
          style={{ left: `${marca * 100}%` }}
          title="Stock mínimo"
        />
      )}
    </span>
  );
}
