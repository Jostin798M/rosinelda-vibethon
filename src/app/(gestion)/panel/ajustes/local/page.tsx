import { Escena } from "@/components/movimiento/escena";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { FormularioAjustes } from "../formulario-ajustes";
import { SECCIONES_AJUSTES } from "../secciones";
import { valoresDeAjustes } from "../valores";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "local");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const valores = await valoresDeAjustes();
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Nombre, dirección, horario y ubicación. Aparece en el sitio, en el mapa y en las facturas."
      />
      <div className="entrada [--paso:1]">
        <FormularioAjustes seccion="local" valores={valores} />
      </div>
    </Escena>
  );
}
