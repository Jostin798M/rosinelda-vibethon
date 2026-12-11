import { bancoDe } from "@/lib/bancos";

/** Sello redondo del banco: su color y sus iniciales (no su logotipo). */
export function SelloBanco({
  banco,
  className = "size-11 text-sm",
}: {
  banco: string;
  className?: string;
}) {
  const b = bancoDe(banco);
  return (
    <span
      aria-hidden="true"
      style={{ backgroundColor: b.fondo, color: b.letra }}
      className={`grid shrink-0 place-items-center rounded-full font-bold tracking-tight shadow-[inset_0_-3px_0_rgb(0_0_0/0.15),inset_0_2px_0_rgb(255_255_255/0.25)] ${className}`}
    >
      <span className={b.sigla.length > 2 ? "text-[0.75em]" : undefined}>
        {b.sigla}
      </span>
    </span>
  );
}
