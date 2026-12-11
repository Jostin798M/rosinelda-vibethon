"use client";

import { startTransition, useEffect, useState } from "react";

/** Cuántas tarjetas se dibujan al entrar: las que caben en la pantalla. */
export const PRIMERAS = 12;

/**
 * Listas largas (60 tarjetas con foto): al entrar a la página se dibujan
 * solo las primeras y el resto justo después, en segundo plano. Así la
 * página aparece antes, sobre todo en celulares.
 *
 * Devuelve false en el primer dibujo y true después.
 */
export function useListaCompleta() {
  const [completa, setCompleta] = useState(false);
  useEffect(() => {
    startTransition(() => setCompleta(true));
  }, []);
  return completa;
}
