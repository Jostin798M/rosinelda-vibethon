import { type ReactNode, ViewTransition } from "react";

/**
 * Elemento que existe en las dos pantallas (por ejemplo, el logo). En vez
 * de desaparecer y volver a aparecer, viaja de su lugar y tamaño anterior
 * al nuevo, como la transición «Transformación» de PowerPoint.
 *
 * El `nombre` debe ser el mismo en ambas pantallas y único en cada una.
 */
export function Compartido({
  nombre,
  children,
}: {
  nombre: string;
  children: ReactNode;
}) {
  return (
    <ViewTransition name={nombre} share="transformar" default="none">
      {children}
    </ViewTransition>
  );
}
