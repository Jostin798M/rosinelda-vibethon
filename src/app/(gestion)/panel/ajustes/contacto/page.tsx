import { Escena } from "@/components/movimiento/escena";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { FormularioAjustes } from "../formulario-ajustes";
import { SECCIONES_AJUSTES } from "../secciones";
import { valoresDeAjustes } from "../valores";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "contacto");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const valores = await valoresDeAjustes();
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Cómo te encuentran los clientes: aparece en el sitio público."
      />
      <div className="entrada [--paso:1]">
        <FormularioAjustes seccion="contacto" valores={valores} />
      </div>
    </Escena>
  );
}
