import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { VentaRapida } from "./venta-rapida";

export default async function PaginaVentaRapida() {
  await exigirPermiso("venta:crear");
  const [productos, ajustes] = await Promise.all([
    disponibilidadDeProductos(db),
    obtenerAjustes(db),
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <VentaRapida productos={productos} ivaBp={ajustes.ivaBp} />
      </div>
    </Escena>
  );
}
