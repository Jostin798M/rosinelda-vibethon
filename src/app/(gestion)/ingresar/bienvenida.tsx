"use client";

import { useEffect, useState } from "react";

export function saludoDeLaHora(hora: number) {
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

/**
 * Saludo y fecha de hoy para quien llega a su turno. Se calcula en el
 * navegador: la página se sirve igual para todos y el servidor no sabe la
 * hora local de cada persona.
 */
export function Bienvenida() {
  const [hoy, setHoy] = useState<{ saludo: string; fecha: string } | null>(
    null,
  );
  useEffect(() => {
    const ahora = new Date();
    setHoy({
      saludo: saludoDeLaHora(ahora.getHours()),
      fecha: ahora.toLocaleDateString("es-EC", {
        weekday: "long",
        day: "numeric",
        month: "long",
      }),
    });
  }, []);
  return (
    <div className="mt-16 hidden h-20 text-center lg:block">
      {hoy && (
        <div className="tras-carga animate-[aparecer_500ms_var(--ease-suave)_200ms_both]">
          <p className="font-titulo text-4xl text-leche">{hoy.saludo}</p>
          <p className="mt-2 text-leche/60 first-letter:uppercase">
            {hoy.fecha}
          </p>
        </div>
      )}
    </div>
  );
}
