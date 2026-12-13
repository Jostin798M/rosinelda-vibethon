import { listarCategorias } from "@/datos/catalogo";
import { estadoDeshacer } from "@/datos/deshacer";
import { costosPorUnidad, listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { puede } from "@/lib/permisos";
import { exigirPermiso } from "@/lib/sesion";
import { NuevoInsumo } from "../nuevo-insumo";
import { SeleccionBodega } from "../seleccion";
import { TituloSubseccion } from "./titulo-subseccion";

/**
 * Encabezado de las listas de Bodega: el título de la subsección y el
 * botón para agregar lo que va en ella (producto o insumo).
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
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <TituloSubseccion veBodega={veBodega} />
      {datosNuevo && (
        <NuevoInsumo
          categorias={datosNuevo.categorias}
          insumos={datosNuevo.insumos}
        />
      )}
    </div>
  );
}

/**
 * Selección para eliminar varios a la vez y Deshacer / Rehacer: solo
 * para quien puede editar el catálogo y la bodega.
 */
async function ConSeleccion({ children }: { children: React.ReactNode }) {
  const { user } = await exigirPermiso("inventario:consultar");
  const puedeEliminar =
    puede(user.role, "inventario:editar") &&
    puede(user.role, "catalogo:editar");
  const estado = puedeEliminar
    ? await estadoDeshacer(db, user.id)
    : { deshacer: null, rehacer: null };
  return (
    <SeleccionBodega
      puede={puedeEliminar}
      deshacer={estado.deshacer}
      rehacer={estado.rehacer}
    >
      {children}
    </SeleccionBodega>
  );
}

export default function LayoutInventario({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <div className="entrada">
        <Encabezado />
      </div>
      <ConSeleccion>{children}</ConSeleccion>
    </>
  );
}
