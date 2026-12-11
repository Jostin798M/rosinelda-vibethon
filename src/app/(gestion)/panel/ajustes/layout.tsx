import { exigirPermiso } from "@/lib/sesion";
import { MenuAjustes } from "./menu-ajustes";

export const metadata = {
  title: { template: "%s · Ajustes", default: "Ajustes" },
};

/** Ajustes por secciones: submenú a la izquierda y la sección a la derecha. */
export default async function LayoutAjustes({
  children,
}: {
  children: React.ReactNode;
}) {
  await exigirPermiso("ajustes:editar");
  return (
    <section className="grid max-w-6xl gap-x-10 lg:grid-cols-[15rem_1fr]">
      <div className="entrada max-lg:hidden">
        <h1 className="mb-6 text-4xl">Ajustes</h1>
        <MenuAjustes />
      </div>
      <div className="min-w-0 lg:pt-1">{children}</div>
    </section>
  );
}
