import { connection } from "next/server";
import { Escena } from "@/components/movimiento/escena";
import { listarRecursos, mediosDelSitio } from "@/datos/recursos";
import { datosDelSitio } from "@/datos/sitio";
import { db } from "@/db";
import { urlMedio } from "@/lib/medios";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { SECCIONES_AJUSTES } from "../secciones";
import { Biblioteca } from "./biblioteca";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "recursos");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  // Lee datos de hoy (el más pedido de la semana): siempre al momento.
  await connection();
  const [recursos, elegidos, sitio] = await Promise.all([
    listarRecursos(db),
    mediosDelSitio(db),
    datosDelSitio(db),
  ]);
  // Lo que sale hoy si no se elige nada: lo mismo que arma la portada.
  const conFoto = [
    sitio.favorito,
    ...sitio.categorias
      .flatMap((c) => c.productos)
      .filter((p) => p.id !== sitio.favorito?.id && p.imagenUrl),
  ]
    .map((p) => p?.imagenUrl)
    .filter((u): u is string => Boolean(u));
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
            "poster-portada": sitio.favorito?.imagenUrl ?? undefined,
            "nosotros-1": conFoto[0],
            "nosotros-2": conFoto[1],
            "nosotros-3": conFoto[2],
          }}
        />
      </div>
    </Escena>
  );
}
