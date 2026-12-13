"use client";

import { useSyncExternalStore } from "react";

function suscribir(cambio: () => void) {
  window.addEventListener("online", cambio);
  window.addEventListener("offline", cambio);
  return () => {
    window.removeEventListener("online", cambio);
    window.removeEventListener("offline", cambio);
  };
}

/**
 * Franja arriba de la pantalla cuando el equipo pierde internet: en caja
 * es clave saber que un cobro no va a salir antes de intentarlo.
 */
export function AvisoConexion() {
  const enLinea = useSyncExternalStore(
    suscribir,
    () => navigator.onLine,
    () => true,
  );
  if (enLinea) return null;
  return (
    <output className="fixed inset-x-0 top-0 z-50 block bg-amarillo px-4 py-2 text-center text-sm font-semibold text-cacao print:hidden">
      Sin conexión. No cobres hasta que vuelva: lo que intentes ahora no se
      guardará.
    </output>
  );
}
