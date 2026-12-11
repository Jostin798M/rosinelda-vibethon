import Link from "next/link";
import { notFound } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { cuentaDeMesa, listarMesas } from "@/datos/mesas";
import { conPromociones } from "@/datos/promociones";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { pantallaSinCaja } from "../../turno/sin-caja";
import { CuentaMesa } from "./cuenta-mesa";

export const metadata = { title: "Mesa" };

export default async function PaginaMesa({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await exigirPermiso("venta:crear");
  const sinCaja = await pantallaSinCaja();
  if (sinCaja) return sinCaja;
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id)) notFound();
  const [datos, productos, ajustes, mesas, cuentasBancarias] =
    await Promise.all([
      cuentaDeMesa(db, id),
      disponibilidadDeProductos(db).then((ps) => conPromociones(db, ps)),
      obtenerAjustes(db),
      listarMesas(db),
      listarCuentas(db, { soloActivas: true }),
    ]);
  if (!datos?.mesa.activa) notFound();
  return (
    <Escena>
      <div className="entrada mb-5 flex flex-wrap items-baseline gap-x-4 gap-y-1 [--paso:1]">
        <Link
          href="/panel/caja/mesas"
          transitionTypes={VOLVER}
          className="text-sm font-semibold text-chocolate-600 underline-offset-4 hover:underline"
        >
          <Flecha direccion="izquierda" className="mr-1" />
          Mesas
        </Link>
        <h2 className="text-3xl">{datos.mesa.nombre}</h2>
        <span className="text-chocolate-600">
          {datos.cuenta ? "Cuenta abierta" : "Libre"}
        </span>
      </div>
      <div className="entrada [--paso:2]">
        <CuentaMesa
          mesaId={datos.mesa.id}
          cuenta={datos.cuenta}
          productos={productos}
          ivaBp={ajustes.ivaBp}
          cuentasBancarias={cuentasBancarias}
          otrasMesas={mesas
            .filter((m) => m.id !== id)
            .map(({ id, nombre, capacidad, cuenta }) => ({
              id,
              nombre,
              capacidad,
              cuenta,
            }))}
        />
      </div>
    </Escena>
  );
}
