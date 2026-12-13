import { Escena } from "@/components/movimiento/escena";
import { listarCajas } from "@/datos/cajas";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { Cajas } from "../cajas";
import { EncabezadoAjuste } from "../encabezado";

export const metadata = { title: "Cajas" };

export default async function Pagina() {
  await exigirPermiso("ajustes:editar");
  const cajas = await listarCajas(db);
  return (
    <Escena>
      <EncabezadoAjuste
        titulo="Cajas"
        descripcion="Los puntos de cobro del local. Cada cajero elige en cuál está y cada una se cuadra por separado."
      />
      <div className="entrada max-w-2xl [--paso:1]">
        <Cajas cajas={cajas} />
      </div>
    </Escena>
  );
}
