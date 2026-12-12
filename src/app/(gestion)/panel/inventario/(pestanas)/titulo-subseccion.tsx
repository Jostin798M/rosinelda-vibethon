"use client";

import { usePathname } from "next/navigation";
import { subseccionDe } from "../menu-bodega";

/** Título y descripción de la subsección de Bodega en la que se está. */
export function TituloSubseccion({ veBodega }: { veBodega: boolean }) {
  const enInventario =
    subseccionDe(usePathname()) === "/panel/inventario/materia-prima";
  return (
    <div>
      <p className="text-sm font-semibold text-chocolate-600 xl:hidden">
        Bodega
      </p>
      <h1 className="text-4xl xl:text-3xl">
        {enInventario ? "Inventario" : "Productos"}
      </h1>
      <p className="mt-2 max-w-2xl text-chocolate-600">
        {enInventario
          ? "La materia prima que hay en bodega. Cada venta descuenta lo que lleva su receta; aquí se repone."
          : veBodega
            ? "Lo que se vende suelto y las partes de «Armar helado» (bases, sabores y toppings), con cuántas porciones quedan."
            : "Qué se puede ofrecer ahora y qué está agotado."}
      </p>
    </div>
  );
}
