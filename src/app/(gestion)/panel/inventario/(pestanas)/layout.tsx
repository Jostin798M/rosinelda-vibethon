import { Pestanas } from "@/components/panel/pestanas";
import { listarCategorias } from "@/datos/catalogo";
import { costosPorUnidad, listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { NuevoInsumo } from "../nuevo-insumo";

export const metadata = { title: "Inventario" };

/**
 * Encabezado común. Todos ven Productos y Armar helado; Materia prima
 * solo administración (caja no la necesita para atender).
 */
async function Encabezado() {
  const { user } = await exigirPermiso("inventario:consultar");
  const veBodega = puede(user.role, "insumos:consultar");
  // Para la ventana «Nuevo producto / Nuevo insumo» (solo administración).
  const datosNuevo =
    puede(user.role, "inventario:editar") && puede(user.role, "catalogo:editar")
      ? await Promise.all([
          listarCategorias(db),
          listarInsumos(db),
          costosPorUnidad(db),
        ]).then(([categorias, insumos, costos]) => ({
          categorias: categorias.map(({ id, nombre }) => ({ id, nombre })),
          insumos: insumos.map(({ id, nombre, unidad, tipo }) => ({
            id,
            nombre,
            unidad,
            tipo,
            costo: costos.get(id) ?? null,
          })),
        }))
      : null;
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
        {datosNuevo && (
          <NuevoInsumo
            categorias={datosNuevo.categorias}
            insumos={datosNuevo.insumos}
          />
        )}
      </div>
      <Pestanas
        etiqueta="Vistas del inventario"
        nombre="inventario-pestana"
        pestanas={[
          { href: "/panel/inventario", titulo: "Productos" },
          { href: "/panel/inventario/armar-helado", titulo: "Armar helado" },
          ...(veBodega
            ? [
                {
                  href: "/panel/inventario/materia-prima",
                  titulo: "Materia prima",
                },
              ]
            : []),
        ]}
      />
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
