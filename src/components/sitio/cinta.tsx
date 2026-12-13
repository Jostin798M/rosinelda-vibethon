/** Cinta inclinada con frases que corren sin parar, como una banda de vitrina. */
export function Cinta({ frases }: { frases: string[] }) {
  const tira = (oculta: boolean) => (
    <ul
      aria-hidden={oculta || undefined}
      className="cinta-tira flex shrink-0 items-center gap-8 pr-8"
    >
      {frases.map((f) => (
        <li key={f} className="flex items-center gap-8 whitespace-nowrap">
          <span>{f}</span>
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            className="size-5 text-amarillo"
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
    <div className="relative z-10 -my-4 -rotate-2 overflow-hidden bg-chocolate py-4 font-titulo text-2xl text-crema shadow-[0_12px_30px_-14px_rgb(61_28_12/0.6)] sm:text-3xl">
      <div className="flex w-max">
        {tira(false)}
        {tira(true)}
      </div>
    </div>
  );
}
