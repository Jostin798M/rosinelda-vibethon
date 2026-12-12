import { useState } from "react";

/**
 * El valor que tenía `actual` antes del último cambio (null al empezar).
 * Lo usan el menú y las pestañas para animar distinto el texto de la
 * sección que se deja.
 */
export function useAnterior<T>(actual: T) {
  const [visto, setVisto] = useState(actual);
  const [anterior, setAnterior] = useState<T | null>(null);
  if (visto !== actual) {
    setAnterior(visto);
    setVisto(actual);
  }
  return anterior;
}
