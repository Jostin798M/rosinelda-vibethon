import { Escena } from "@/components/movimiento/escena";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { listarInsumos } from "@/datos/inventario";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { TarjetasInsumos } from "./tarjetas-insumos";

export const metadata = { title: "Materia prima" };

/** Pestaña Materia prima: solo administración. */
export default async function MateriaPrima({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await exigirPermiso("insumos:consultar");
  const [insumos, productos, { q }] = await Promise.all([
    listarInsumos(db),
    disponibilidadDeProductos(db, { incluirInactivos: true }),
    searchParams,
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <TarjetasInsumos
          key={q ?? ""}
          insumos={insumos}
          productos={productos.map((p) => ({
            nombre: p.nombre,
            texto: `${p.nombre} ${p.categoria}`,
          }))}
          busquedaInicial={q?.slice(0, 60) ?? ""}
        />
      </div>
    </Escena>
  );
}
