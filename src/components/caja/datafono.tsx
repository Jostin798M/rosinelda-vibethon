import { formatearDolares } from "@/lib/dinero";

export type FaseDatafono = "espera" | "leyendo" | "procesando" | "rechazada";

const TECLAS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "✕", "0", "✓"];

/**
 * Dibujo de un datáfono, solo de adorno. La tarjeta del cliente se acerca
 * al aparato y la pantalla cuenta lo que pasa; quien usa lector de
 * pantalla oye el mismo mensaje (aria-live).
 */
export function Datafono({
  totalCentavos,
  fase,
  motivo,
}: {
  totalCentavos: number;
  fase: FaseDatafono;
  motivo?: string;
}) {
  const mensaje = {
    espera: "Inserte o acerque la tarjeta",
    leyendo: "Leyendo tarjeta…",
    procesando: "Procesando…",
    rechazada: "Rechazada",
  }[fase];

  return (
    <div className="relative mx-auto flex h-60 w-full max-w-xs items-end justify-center overflow-hidden rounded-3xl bg-crema-300/60 pt-6">
      {/* Ondas «sin contacto» mientras se lee */}
      {fase === "leyendo" && (
        <span
          aria-hidden="true"
          className="absolute top-10 left-1/2 size-24 -translate-x-1/2 animate-[onda-datafono_1s_ease-out_infinite] rounded-full border-2 border-fucsia-700/40"
        />
      )}

      {/* El aparato */}
      <div
        aria-hidden="true"
        className="relative z-10 flex h-52 w-36 flex-col items-center rounded-t-[1.75rem] bg-[#2b2b2e] px-3 pt-3 shadow-[inset_0_2px_0_rgb(255_255_255/0.12),inset_0_-6px_0_rgb(0_0_0/0.3)]"
      >
        {/* Ranura de la impresora */}
        <span className="mb-2 h-1.5 w-20 rounded-full bg-black/60" />
        {/* Pantalla */}
        <div
          className={`flex h-[4.5rem] w-full flex-col justify-between rounded-lg px-2 py-1.5 font-mono text-[0.6rem] leading-tight shadow-[inset_0_2px_4px_rgb(0_0_0/0.35)] transition-colors ${
            fase === "rechazada"
              ? "bg-[#f7c6d8] text-[#7a0f3e]"
              : "bg-[#cfe8c8] text-[#1d3a1a]"
          }`}
        >
          <span className="flex justify-between opacity-70">
            <span>VENTA</span>
            <span>ROSINELDA</span>
          </span>
          <span className="text-center text-sm font-bold tabular-nums">
            {formatearDolares(totalCentavos)}
          </span>
          <span
            className={`text-center ${fase === "procesando" || fase === "leyendo" ? "animate-pulse" : ""}`}
          >
            {fase === "rechazada" ? "RECHAZADA" : mensaje.toUpperCase()}
          </span>
        </div>
        {/* Teclado */}
        <div className="mt-2.5 grid w-full grid-cols-3 gap-1.5 px-1">
          {TECLAS.map((t) => (
            <span
              key={t}
              className={`grid h-4 place-items-center rounded-[0.3rem] text-[0.5rem] font-bold ${
                t === "✕"
                  ? "bg-[#d6455d] text-white"
                  : t === "✓"
                    ? "bg-[#3fa66a] text-white"
                    : "bg-[#4a4a50] text-white/80"
              }`}
            >
              {t}
            </span>
          ))}
        </div>
      </div>

      {/* La tarjeta del cliente (sin datos) */}
      <span
        aria-hidden="true"
        data-fase={fase}
        className="tarjeta-datafono absolute right-3 bottom-5 z-20 h-14 w-[5.5rem] rounded-lg bg-[linear-gradient(135deg,#e5267c,#8a1a52)] shadow-[0_6px_14px_rgb(61_28_12/0.3)]"
      >
        <span className="absolute top-3 left-2.5 h-3 w-4 rounded-[0.2rem] bg-[#f2d27a]" />
        <span className="absolute right-2.5 bottom-2.5 h-1.5 w-8 rounded-full bg-white/40" />
      </span>

      <p aria-live="polite" className="sr-only">
        {fase === "rechazada" ? `Rechazada. ${motivo ?? ""}` : mensaje}
      </p>
    </div>
  );
}
