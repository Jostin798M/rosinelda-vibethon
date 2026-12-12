import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { exigirPermiso } from "@/lib/sesion";
import { crearInsumoAccion } from "../acciones";
import { FormularioNuevo } from "../formularios-insumo";

export const metadata = { title: "Nuevo insumo" };

async function Formulario() {
  await exigirPermiso("inventario:editar");
  return <FormularioNuevo accion={crearInsumoAccion} />;
}

export default function NuevoInsumo() {
  return (
    <Escena>
      <section className="max-w-4xl">
        <Link
          href="/panel/inventario/materia-prima"
          transitionTypes={VOLVER}
          className="entrada mb-6 inline-block text-sm text-chocolate-600 underline-offset-4 hover:text-fucsia-700 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          Materia prima
        </Link>
        <h1 className="entrada mb-8 text-4xl [--paso:1]">Nuevo insumo</h1>
        <div className="entrada max-w-2xl [--paso:2]">
          <Formulario />
        </div>
      </section>
    </Escena>
  );
}
