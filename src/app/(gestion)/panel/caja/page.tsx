import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { conPromociones } from "@/datos/promociones";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { pantallaSinCaja } from "./turno/sin-caja";
import { VentaRapida } from "./venta-rapida";

export default async function PaginaVentaRapida() {
  await exigirPermiso("venta:crear");
  const sinCaja = await pantallaSinCaja();
  if (sinCaja) return sinCaja;
  const [productos, ajustes, cuentas] = await Promise.all([
    disponibilidadDeProductos(db).then((ps) => conPromociones(db, ps)),
    obtenerAjustes(db),
    listarCuentas(db, { soloActivas: true }),
  ]);
  return (
    <Escena>
      <div className="entrada [--paso:1]">
        <VentaRapida
          productos={productos}
          ivaBp={ajustes.ivaBp}
          cuentas={cuentas}
        />
      </div>
    </Escena>
  );
}
