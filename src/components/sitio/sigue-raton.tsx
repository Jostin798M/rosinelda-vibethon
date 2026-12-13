"use client";

import { type ReactNode, useRef } from "react";

/**
 * Las imágenes de dentro (con la clase `profundo` y `[--prof:n]`) se
 * corren un poco hacia donde va el mouse, cada una según su profundidad.
 * Solo con mouse y si no se pidió menos movimiento.
 */
export function SigueRaton({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const cuadro = useRef(0);

  const mover = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const { clientX, clientY } = e;
    cancelAnimationFrame(cuadro.current);
    cuadro.current = requestAnimationFrame(() => {
      const el = caja.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty(
        "--mx",
        String(((clientX - r.left) / r.width) * 2 - 1),
      );
      el.style.setProperty(
        "--my",
        String(((clientY - r.top) / r.height) * 2 - 1),
      );
    });
  };
  const soltar = () => {
    caja.current?.style.setProperty("--mx", "0");
    caja.current?.style.setProperty("--my", "0");
  };

  return (
    <div
      ref={caja}
      onPointerMove={mover}
      onPointerLeave={soltar}
      className={className}
    >
      {children}
    </div>
  );
}
