import { Escena } from "@/components/movimiento/escena";
import { textosCambiados } from "@/datos/textos-sitio";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { FormularioTextos } from "../formulario-textos";
import { SECCIONES_AJUSTES } from "../secciones";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "legales");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const cambiados = await textosCambiados(db);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Se publican en el sitio y se enlazan en el pie de página y en el ingreso del personal. Son un texto base: revísalas con tu asesoría legal."
      />
      <p className="entrada -mt-5 mb-8 text-sm">
        <span className="flex gap-4">
          <a
            href="/privacidad"
            target="_blank"
            rel="noopener"
            className="font-semibold text-fucsia-700 hover:underline"
          >
            Ver privacidad
          </a>
          <a
            href="/terminos"
            target="_blank"
            rel="noopener"
            className="font-semibold text-fucsia-700 hover:underline"
          >
            Ver términos
          </a>
        </span>
      </p>
      <div className="entrada [--paso:1]">
        <FormularioTextos grupo="legales" cambiados={cambiados} />
      </div>
    </Escena>
  );
}
