import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { NOMBRE_TIPO } from "@/lib/cantidades";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { ProductosDisponibles } from "./productos-disponibles";

/** Pestaña Productos: la ven todos los roles. */
export default async function InventarioProductos({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user } = await exigirPermiso("inventario:consultar");
  const veBodega = puede(user.role, "insumos:consultar");
  // Administración ve también lo que no está a la venta, para reactivarlo.
  const [productos, insumos, { q }] = await Promise.all([
    disponibilidadDeProductos(db, {
      incluirInactivos: puede(user.role, "catalogo:editar"),
    }),
    veBodega ? listarInsumos(db) : null,
    searchParams,
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <ProductosDisponibles
          key={q ?? ""}
          productos={productos}
          insumos={
            insumos?.map((i) => ({
              nombre: i.nombre,
              texto: `${i.nombre} ${NOMBRE_TIPO[i.tipo]}`,
            })) ?? null
          }
          busquedaInicial={q?.slice(0, 60) ?? ""}
        />
      </div>
    </Escena>
  );
}
