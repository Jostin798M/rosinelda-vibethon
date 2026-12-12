import { Escena } from "@/components/movimiento/escena";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { datosDeInventario } from "./datos-pestanas";
import { ProductosDisponibles } from "./productos-disponibles";

/**
 * Bodega › Productos: lo que se vende suelto y las partes de «Armar
 * helado» (bases, sabores, toppings). La ven todos los roles.
 */
export default async function InventarioProductos({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user } = await exigirPermiso("inventario:consultar");
  const [{ productos, otras }, { q }] = await Promise.all([
    datosDeInventario({
      // Administración ve también lo que no está a la venta, para reactivarlo.
      conInactivos: puede(user.role, "catalogo:editar"),
      conBodega: puede(user.role, "insumos:consultar"),
    }),
    searchParams,
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <ProductosDisponibles
          key={q ?? ""}
          productos={productos}
          otras={otras("productos")}
          busquedaInicial={q?.slice(0, 60) ?? ""}
        />
      </div>
    </Escena>
  );
}
