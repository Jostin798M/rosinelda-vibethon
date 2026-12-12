"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Vuelve a pedir las cifras cada minuto mientras la pestaña está a la
 * vista (y al volver a ella), para que el panel siga al día sin recargar.
 */
export function Refrescar({ cadaMs = 60_000 }: { cadaMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const refrescar = () => {
      if (!document.hidden) router.refresh();
    };
    const id = setInterval(refrescar, cadaMs);
    document.addEventListener("visibilitychange", refrescar);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", refrescar);
    };
  }, [router, cadaMs]);
  return null;
}
