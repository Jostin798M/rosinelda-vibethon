import Link from "next/link";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";

/** Título de una sección de Ajustes; en el celular, con «← Ajustes». */
export function EncabezadoAjuste({
  titulo,
  descripcion,
}: {
  titulo: string;
  descripcion: string;
}) {
  return (
    <div className="entrada mb-8">
      <Link
        href="/panel/ajustes"
        transitionTypes={VOLVER}
        className="mb-2 inline-block text-sm font-semibold text-chocolate-600 hover:text-fucsia-700 lg:hidden"
      >
        <Flecha direccion="izquierda" className="mr-1" />
        Ajustes
      </Link>
      <h2 className="text-3xl lg:mt-1">{titulo}</h2>
      <p className="mt-1 text-chocolate-600">{descripcion}</p>
    </div>
  );
}
