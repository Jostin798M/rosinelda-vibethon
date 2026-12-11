import type { CSSProperties } from "react";

/**
 * Retraso escalonado para un bloque con la clase `entrada` cuando el
 * número viene de una lista (filas, opciones del menú). Se limita a 8
 * pasos para que las listas largas no tarden en aparecer.
 */
export function paso(n: number): CSSProperties {
  return { "--paso": Math.min(n, 8) } as CSSProperties;
}
