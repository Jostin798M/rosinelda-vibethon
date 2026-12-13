import { Escena } from "@/components/movimiento/escena";
import { textosCambiados } from "@/datos/textos-sitio";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { FormularioTextos } from "../formulario-textos";
import { SECCIONES_AJUSTES } from "../secciones";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "sitio");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const cambiados = await textosCambiados(db);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Lo que dice la portada del sitio. Los productos, precios, promociones y sabores salen solos de Bodega y Promociones."
      />
      <p className="entrada -mt-5 mb-8 text-sm">
        <a
          href="/"
          target="_blank"
          rel="noopener"
          className="font-semibold text-fucsia-700 hover:underline"
        >
          Ver la portada
        </a>
      </p>
      <div className="entrada [--paso:1]">
        <FormularioTextos grupo="sitio" cambiados={cambiados} />
      </div>
    </Escena>
  );
}
