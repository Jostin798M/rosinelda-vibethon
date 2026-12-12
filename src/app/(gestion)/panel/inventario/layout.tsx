import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { MenuBodega } from "./menu-bodega";

export const metadata = {
  title: { template: "%s · Bodega", default: "Bodega" },
};

/**
 * Bodega en dos subsecciones, como Ajustes: Productos (lo que se vende y
 * las partes de «Armar helado») e Inventario (la materia prima, solo
 * administración).
 */
export default async function LayoutBodega({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await exigirPermiso("inventario:consultar");
  const veBodega = puede(user.role, "insumos:consultar");
  return (
    <section
      className={`grid max-w-7xl gap-x-10 gap-y-5 ${veBodega ? "xl:grid-cols-[14rem_minmax(0,1fr)]" : ""}`}
    >
      {veBodega && (
        <div className="entrada space-y-5">
          <h1 className="text-4xl max-xl:hidden">Bodega</h1>
          <MenuBodega veBodega={veBodega} />
        </div>
      )}
      <div className="min-w-0">{children}</div>
    </section>
  );
}
