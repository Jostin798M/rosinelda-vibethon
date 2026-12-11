import { Escena } from "@/components/movimiento/escena";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { TarjetasInsumos } from "./tarjetas-insumos";

export const metadata = { title: "Materia prima" };

/** Pestaña Materia prima: solo administración. */
export default async function MateriaPrima() {
  await exigirPermiso("insumos:consultar");
  const insumos = await listarInsumos(db);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <TarjetasInsumos insumos={insumos} />
      </div>
    </Escena>
  );
}
