import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { ProductosDisponibles } from "./productos-disponibles";

/** Pestaña Productos: la ven todos los roles. */
export default async function InventarioProductos() {
  await exigirPermiso("inventario:consultar");
  const productos = await disponibilidadDeProductos(db);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <ProductosDisponibles productos={productos} />
      </div>
    </Escena>
  );
}
