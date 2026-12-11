import Link from "next/link";
import { AVANZAR } from "@/components/movimiento/tipos";
import { Pestanas } from "@/components/panel/pestanas";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";

export const metadata = { title: "Inventario" };

/**
 * Encabezado común. Administración ve las dos pestañas; caja y meseros
 * solo la de productos (la materia prima no la necesitan para atender).
 */
async function Encabezado() {
  const { user } = await exigirPermiso("inventario:consultar");
  const veBodega = puede(user.role, "insumos:consultar");
  return (
    <div className="mb-6 space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl">Inventario</h1>
          <p className="mt-2 text-chocolate-600">
            {veBodega
              ? "Qué se puede vender y qué hay en bodega. Cada venta descuenta los insumos de su receta."
              : "Qué se puede ofrecer ahora y qué está agotado."}
          </p>
        </div>
        {puede(user.role, "inventario:editar") && (
          <Link
            href="/panel/inventario/nuevo"
            transitionTypes={AVANZAR}
            className="rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-fucsia"
          >
            Nuevo insumo
          </Link>
        )}
      </div>
      {veBodega && (
        <Pestanas
          etiqueta="Vistas del inventario"
          nombre="inventario-pestana"
          pestanas={[
            { href: "/panel/inventario", titulo: "Productos" },
            {
              href: "/panel/inventario/materia-prima",
              titulo: "Materia prima",
            },
          ]}
        />
      )}
    </div>
  );
}

export default function LayoutInventario({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <section className="max-w-6xl">
      <div className="entrada">
        <Encabezado />
      </div>
      {children}
    </section>
  );
}
