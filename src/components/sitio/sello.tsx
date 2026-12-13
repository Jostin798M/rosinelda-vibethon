/**
 * Sello redondo con texto que gira alrededor (como la etiqueta de un
 * frasco). El centro lleva lo que se le pase.
 */
export function Sello({
  id,
  texto,
  children,
  className = "",
}: {
  /** Único en la página: lo usa el trazado circular del texto. */
  id: string;
  texto: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`sello grid place-items-center ${className.includes("absolute") ? "" : "relative"} ${className}`}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 200 200"
        className="sello-gira absolute inset-0 size-full"
      >
        <defs>
          <path
            id={id}
            d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"
          />
        </defs>
        <text className="fill-current font-sans text-[19px] font-bold tracking-[0.22em] uppercase">
          <textPath href={`#${id}`}>{texto}</textPath>
        </text>
      </svg>
      <div className="relative">{children}</div>
    </div>
  );
}
