import { Escena } from "@/components/movimiento/escena";
import { EncabezadoAjuste } from "../encabezado";
import { FormularioAjustes } from "../formulario-ajustes";
import { SECCIONES_AJUSTES } from "../secciones";
import { valoresDeAjustes } from "../valores";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "impuestos");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  const valores = await valoresDeAjustes();
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="El IVA se aplica a cada venta nueva; los datos de facturación salen en cada factura."
      />
      <div className="entrada [--paso:1]">
        <FormularioAjustes seccion="impuestos" valores={valores} />
      </div>
    </Escena>
  );
}
