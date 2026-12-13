/**
 * Lo que se ve mientras carga una página del panel: la forma de lo que
 * viene (título y tarjetas), quieta si la persona pidió menos movimiento.
 */
export function EsqueletoPanel({
  titulo,
  tarjetas = 6,
}: {
  titulo: string;
  tarjetas?: number;
}) {
  return (
    <div aria-busy="true" aria-live="polite">
      <h1 className="text-4xl">{titulo}</h1>
      <p className="sr-only">Cargando…</p>
      <div className="mt-4 h-5 w-2/3 max-w-md rounded-full bg-chocolate/10 motion-safe:animate-pulse" />
      <div className="mt-8 grid grid-cols-[repeat(auto-fill,minmax(14rem,1fr))] gap-4">
        {Array.from({ length: tarjetas }, (_, i) => (
          <div
            // biome-ignore lint/suspicious/noArrayIndexKey: marcadores fijos
            key={i}
            className="h-36 rounded-3xl bg-chocolate/[0.06] motion-safe:animate-pulse"
          />
        ))}
      </div>
    </div>
  );
}
