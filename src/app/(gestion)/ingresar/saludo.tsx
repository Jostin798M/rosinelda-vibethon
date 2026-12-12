"use client";

import { useEffect, useState } from "react";

function saludoDeLaHora(hora: number) {
  if (hora < 12) return "Buenos días";
  if (hora < 19) return "Buenas tardes";
  return "Buenas noches";
}

/**
 * Saludo según la hora de quien abre la página (solo en computador). Se
 * calcula en el navegador: el servidor no sabe la hora local de Ibarra
 * de cada persona y la página se sirve igual para todos.
 */
export function Saludo() {
  const [texto, setTexto] = useState<string | null>(null);
  useEffect(() => {
    setTexto(saludoDeLaHora(new Date().getHours()));
  }, []);
  return (
    <p className="mb-3 hidden h-6 font-semibold text-fucsia-700 lg:block">
      {texto && (
        <span className="animate-[aparecer_400ms_var(--ease-suave)_both]">
          {texto}, que tengas un buen turno.
        </span>
      )}
    </p>
  );
}
