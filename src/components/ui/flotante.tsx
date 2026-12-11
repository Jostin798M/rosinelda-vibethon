"use client";

import type { ReactNode } from "react";
import { useSyncExternalStore } from "react";
import { createPortal } from "react-dom";

const nada = () => () => {};

/**
 * Dibuja su contenido directo en <body>. Para barras y hojas fijas en la
 * pantalla: así ninguna animación o transición de página de los
 * contenedores puede «atraparlas» y moverlas con el contenido.
 */
export function Flotante({ children }: { children: ReactNode }) {
  // En el servidor no hay <body> al que llevarlo: se dibuja al hidratar.
  const enNavegador = useSyncExternalStore(
    nada,
    () => true,
    () => false,
  );
  return enNavegador ? createPortal(children, document.body) : null;
}
