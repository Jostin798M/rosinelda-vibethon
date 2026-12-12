"use client";

export type OpcionEstado<T extends string> = {
  valor: T;
  texto: string;
  cuenta: number;
  /** Color del punto (clase de fondo). */
  punto: string;
};

/**
 * Filtro por estado de Bodega: «Todos» y cada estado con su punto de
 * color y cuántos hay. Los estados sin nada no se muestran.
 */
export function FiltroEstado<T extends string>({
  opciones,
  actual,
  alCambiar,
  total,
}: {
  opciones: OpcionEstado<T>[];
  actual: T | null;
  alCambiar: (v: T | null) => void;
  total: number;
}) {
  const clase =
    "inline-flex h-10 shrink-0 items-center gap-2 rounded-full border border-chocolate/15 bg-papel px-4 text-sm font-semibold transition-colors hover:border-chocolate/40 aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema";
  return (
    <fieldset className="min-w-0">
      <legend className="mb-1.5 text-xs font-semibold text-chocolate-600">
        Estado
      </legend>
      <div className="-mx-4 flex gap-2 sin-barra overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          aria-pressed={actual === null}
          onClick={() => alCambiar(null)}
          className={clase}
        >
          Todos
          <span className="tabular-nums opacity-70">{total}</span>
        </button>
        {opciones
          .filter((o) => o.cuenta > 0 || o.valor === actual)
          .map((o) => (
            <button
              key={o.valor}
              type="button"
              aria-pressed={actual === o.valor}
              onClick={() => alCambiar(actual === o.valor ? null : o.valor)}
              className={clase}
            >
              <span
                aria-hidden="true"
                className={`size-2.5 rounded-full ${o.punto}`}
              />
              {o.texto}
              <span className="tabular-nums opacity-70">{o.cuenta}</span>
            </button>
          ))}
      </div>
    </fieldset>
  );
}
