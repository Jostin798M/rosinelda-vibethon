import { type ReactNode, ViewTransition } from "react";

/**
 * Envuelve una página completa para que entre y salga como una
 * diapositiva: la anterior se retira rápido hacia un lado y la nueva llega
 * desde el otro. «volver» llega desde la izquierda; cualquier otra
 * navegación, desde la derecha.
 *
 * Debe ser lo primero que devuelve la página (antes de cualquier
 * etiqueta): React solo anima la entrada y la salida del <ViewTransition>
 * más externo de lo que cambia.
 *
 * Dentro, cada bloque con la clase `entrada` (y `[--paso:n]`) llega uno
 * tras otro, para que la pantalla se arme poco a poco (ver globals.css).
 *
 * Usa la API View Transitions del navegador. Si no la soporta, la página
 * cambia normalmente.
 */
export function Escena({ children }: { children: ReactNode }) {
  return (
    <ViewTransition
      enter={{ volver: "escena-volver", default: "escena-avanzar" }}
      exit={{ volver: "sale-volver", default: "sale-avanzar" }}
      default="none"
    >
      {children}
    </ViewTransition>
  );
}
