import { Escena } from "@/components/movimiento/escena";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { datosDeInventario } from "../datos-pestanas";
import { ProductosDisponibles } from "../productos-disponibles";

export const metadata = { title: "Armar helado" };

/**
 * Pestaña Armar helado: las partes que se eligen al armar un helado. No
 * son materia prima repetida: cada una es la porción que se vende (con su
 * precio) y descuenta de la bodega lo que lleva.
 */
export default async function InventarioArmarHelado({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { user } = await exigirPermiso("inventario:consultar");
  const [{ partes, otras }, { q }] = await Promise.all([
    datosDeInventario({
      conInactivos: puede(user.role, "catalogo:editar"),
      conBodega: puede(user.role, "insumos:consultar"),
    }),
    searchParams,
  ]);
  return (
    <Escena>
      <div className="entrada space-y-5 [--paso:1]">
        <p className="max-w-3xl rounded-2xl bg-crema-200/70 px-5 py-4 text-sm">
          Bases, sabores y toppings que se eligen en «Armar helado». Cada uno es
          la porción que se cobra: por ejemplo, una bola de mora cuesta su
          precio y descuenta 80 g de «Helado de mora» de la materia prima.
        </p>
        <ProductosDisponibles
          key={q ?? ""}
          productos={partes}
          otras={otras("armar")}
          busquedaInicial={q?.slice(0, 60) ?? ""}
          placeholder="Buscar sabor, base o topping…"
        />
      </div>
    </Escena>
  );
}
