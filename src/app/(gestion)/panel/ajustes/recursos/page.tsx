import { Escena } from "@/components/movimiento/escena";
import { listarRecursos, mediosDelSitio } from "@/datos/recursos";
import { db } from "@/db";
import { urlMedio } from "@/lib/medios";
import { EncabezadoAjuste } from "../encabezado";
import { SECCIONES_AJUSTES } from "../secciones";
import { Biblioteca } from "./biblioteca";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "recursos");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  const [recursos, elegidos] = await Promise.all([
    listarRecursos(db),
    mediosDelSitio(db),
  ]);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Cambia el video de la portada y las fotos del sitio. Se guardan en Vercel Blob; las fotos de productos se cambian en Bodega."
      />
      <div className="entrada [--paso:1]">
        <Biblioteca
          recursos={recursos}
          elegidos={elegidos}
          originales={{
            "video-portada": urlMedio("sitio/todos-los-productos-vertical.mp4"),
          }}
        />
      </div>
    </Escena>
  );
}
