"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** Vuelve a pedir la página cada tanto mientras el pedido sigue en curso. */
export function Actualizar({ cada = 15_000 }: { cada?: number }) {
  const router = useRouter();
  useEffect(() => {
    const reloj = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, cada);
    return () => clearInterval(reloj);
  }, [router, cada]);
  return null;
}
