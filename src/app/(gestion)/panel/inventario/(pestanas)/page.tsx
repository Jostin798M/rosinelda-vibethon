import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { ProductosDisponibles } from "./productos-disponibles";

/** Pestaña Productos: la ven todos los roles. */
export default async function InventarioProductos() {
  const { user } = await exigirPermiso("inventario:consultar");
  // Administración ve también lo que no está a la venta, para reactivarlo.
  const productos = await disponibilidadDeProductos(db, {
    incluirInactivos: puede(user.role, "catalogo:editar"),
  });
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <ProductosDisponibles productos={productos} />
      </div>
    </Escena>
  );
}
