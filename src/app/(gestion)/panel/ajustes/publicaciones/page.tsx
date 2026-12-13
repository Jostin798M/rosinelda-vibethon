import { Escena } from "@/components/movimiento/escena";
import { listarPublicaciones } from "@/datos/publicaciones";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { EncabezadoAjuste } from "../encabezado";
import { SECCIONES_AJUSTES } from "../secciones";
import { GestorPublicaciones } from "./gestor";

const S = SECCIONES_AJUSTES.find((s) => s.slug === "publicaciones");

export const metadata = { title: S?.titulo };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const publicaciones = await listarPublicaciones(db);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo={S?.titulo ?? ""}
        descripcion="Las que salen en la sección «En nuestras redes» del sitio. Pega el enlace y listo."
      />
      <div className="entrada [--paso:1]">
        <GestorPublicaciones publicaciones={publicaciones} />
      </div>
    </Escena>
  );
}
