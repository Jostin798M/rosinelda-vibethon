import Image from "next/image";

/**
 * Cinta inclinada con las bolas de helado que hay hoy, en foto. Corre al
 * revés que la cinta de frases, para que se crucen como dos bandas.
 */
export function CintaSabores({
  sabores,
}: {
  sabores: { id: number; nombre: string; imagenUrl: string }[];
}) {
  if (sabores.length === 0) return null;
  const tira = (oculta: boolean) => (
    <ul
      aria-hidden={oculta || undefined}
      className="cinta-tira cinta-reversa flex shrink-0 items-center gap-6 pr-6 sm:gap-8 sm:pr-8"
    >
      {sabores.map((s) => (
        <li key={s.id} className="flex items-center gap-6 sm:gap-8">
          <span className="flex flex-col items-center gap-1.5">
            <span className="relative block size-16 overflow-hidden rounded-full ring-4 ring-leche shadow-[0_8px_16px_-8px_rgb(0_0_0/0.6)] sm:size-20">
              <Image
                src={s.imagenUrl}
                alt={oculta ? "" : `Bola de ${s.nombre.toLowerCase()}`}
                fill
                sizes="80px"
                className="object-cover"
              />
            </span>
            <span className="text-xs font-semibold whitespace-nowrap text-leche/90 sm:text-sm">
              {s.nombre}
            </span>
          </span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="mb-5 size-5 shrink-0 text-amarillo"
          >
            <path
              fill="currentColor"
              d="M10 0l2.6 7.4L20 10l-7.4 2.6L10 20l-2.6-7.4L0 10l7.4-2.6z"
            />
          </svg>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="cinta-sabores relative z-10 rotate-1 overflow-hidden bg-fucsia-fondo py-4 shadow-[0_12px_30px_-14px_rgb(61_28_12/0.6)]">
      <h2 className="sr-only">Sabores de hoy</h2>
      <div className="flex w-max">
        {tira(false)}
        {tira(true)}
      </div>
    </div>
  );
}
