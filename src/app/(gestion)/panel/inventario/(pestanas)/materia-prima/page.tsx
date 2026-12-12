import { Escena } from "@/components/movimiento/escena";
import { exigirPermiso } from "@/lib/sesion";
import { datosDeInventario } from "../datos-pestanas";
import { TarjetasInsumos } from "./tarjetas-insumos";

export const metadata = { title: "Inventario" };

/** Bodega › Inventario: la materia prima. Solo administración. */
export default async function MateriaPrima({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  await exigirPermiso("insumos:consultar");
  const [{ insumos, otras }, { q }] = await Promise.all([
    datosDeInventario({ conInactivos: true, conBodega: true }),
    searchParams,
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <TarjetasInsumos
          key={q ?? ""}
          insumos={insumos ?? []}
          otras={otras("bodega")}
          busquedaInicial={q?.slice(0, 60) ?? ""}
        />
      </div>
    </Escena>
  );
}
