/**
 * Gráficos sin interacción (se dibujan en el servidor): una barra dividida
 * en partes, barras ordenadas y una lista de niveles.
 */

export type Parte = {
  nombre: string;
  valor: number;
  texto: string;
  detalle?: string;
  /** Clase de fondo de la parte (por ejemplo bg-serie-1). */
  color: string;
};

/**
 * Cómo se reparte un total en pocas partes (hasta 6): una barra alta con
 * cada parte separada por un espacio y, debajo, la leyenda con el nombre,
 * el monto y el porcentaje. El porcentaje va sobre la parte si cabe.
 */
export function BarraDePartes({
  titulo,
  partes,
}: {
  titulo: string;
  partes: Parte[];
}) {
  const total = partes.reduce((s, p) => s + p.valor, 0);
  const pct = (v: number) => (total > 0 ? Math.round((v / total) * 100) : 0);
  return (
    <figure>
      <div
        role="img"
        aria-label={`${titulo}: ${partes.map((p) => `${p.nombre} ${p.texto} (${pct(p.valor)} %)`).join(", ")}`}
        className="flex h-12 gap-0.5 overflow-hidden rounded-lg bg-crema-200"
      >
        {total > 0 &&
          partes
            .filter((p) => p.valor > 0)
            .map((p) => (
              <div
                key={p.nombre}
                className={`grid min-w-1 place-items-center first:rounded-l-lg last:rounded-r-lg ${p.color}`}
                style={{ flexGrow: p.valor, flexBasis: 0 }}
                title={`${p.nombre}: ${p.texto}`}
              >
                {pct(p.valor) >= 14 && (
                  <span className="text-sm font-semibold text-white tabular-nums [text-shadow:0_1px_2px_rgb(0_0_0/0.25)]">
                    {pct(p.valor)} %
                  </span>
                )}
              </div>
            ))}
      </div>
      <ul className="mt-4 space-y-2.5">
        {partes.map((p) => (
          <li key={p.nombre} className="flex items-center gap-3 text-sm">
            <span
              aria-hidden="true"
              className={`size-3 shrink-0 rounded-sm ${p.color}`}
            />
            <span className="flex-1">
              {p.nombre}
              {p.detalle && (
                <span className="text-chocolate-600"> · {p.detalle}</span>
              )}
            </span>
            <span className="font-semibold tabular-nums">{p.texto}</span>
            <span className="w-11 text-right text-chocolate-600 tabular-nums">
              {pct(p.valor)} %
            </span>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export type Fila = {
  clave: string | number;
  nombre: string;
  /** Texto pequeño bajo el nombre (por ejemplo, el monto). */
  detalle?: string;
  valor: number;
  texto: string;
};

/** Barras horizontales de mayor a menor, un solo color. */
export function BarrasOrdenadas({
  titulo,
  filas,
  vacio,
}: {
  titulo: string;
  filas: Fila[];
  vacio: string;
}) {
  if (filas.length === 0)
    return (
      <p className="py-6 text-center text-sm text-chocolate-600">{vacio}</p>
    );
  const maximo = Math.max(...filas.map((f) => f.valor), 1);
  return (
    <ol aria-label={titulo} className="space-y-3">
      {filas.map((f, i) => (
        <li
          key={f.clave}
          className="grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-2 sm:grid-cols-[1.25rem_minmax(0,11rem)_minmax(0,1fr)] sm:items-center"
        >
          <span className="text-sm text-chocolate-600 tabular-nums">
            {i + 1}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">
              {f.nombre}
            </span>
            {f.detalle && (
              <span className="block text-xs text-chocolate-600 tabular-nums">
                {f.detalle}
              </span>
            )}
          </span>
          <span className="col-start-2 mt-1 flex items-center gap-2 sm:col-start-3 sm:mt-0">
            <span className="h-3 min-w-0 flex-1">
              <span
                aria-hidden="true"
                className="block h-full rounded-r-[4px] bg-serie-1"
                style={{ width: `${Math.max((f.valor / maximo) * 100, 2)}%` }}
              />
            </span>
            <span className="w-14 shrink-0 text-right text-sm font-semibold tabular-nums">
              {f.texto}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

export type Nivel = {
  clave: string | number;
  nombre: string;
  /** 0 a 1: cuánto hay frente al mínimo. */
  proporcion: number;
  estado: "agotado" | "bajo";
  texto: string;
  href?: string;
};

/** Lista de niveles (stock frente a su mínimo) con su estado escrito. */
export function ListaDeNiveles({ niveles }: { niveles: Nivel[] }) {
  return (
    <ul className="space-y-3.5">
      {niveles.map((n) => (
        <li key={n.clave}>
          <div className="flex items-baseline justify-between gap-3 text-sm">
            <span className="min-w-0 truncate font-semibold">{n.nombre}</span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${n.estado === "agotado" ? "bg-rojo/15 text-rojo" : "bg-amarillo/30 text-chocolate"}`}
            >
              {n.estado === "agotado" ? "Agotado" : "Bajo"}
            </span>
          </div>
          <div
            aria-hidden="true"
            className="mt-1.5 h-2 overflow-hidden rounded-full bg-crema-300"
          >
            <div
              className={`h-full rounded-full ${n.estado === "agotado" ? "bg-rojo" : "bg-amarillo"}`}
              style={{
                width: `${Math.min(100, Math.max(n.proporcion * 100, 0))}%`,
              }}
            />
          </div>
          <p className="mt-1 text-xs text-chocolate-600">{n.texto}</p>
        </li>
      ))}
    </ul>
  );
}
