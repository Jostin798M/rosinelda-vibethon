import { GuardarPedidoWeb, type PedidoWeb } from "@/components/caja/pedido-web";
import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { conPromociones } from "@/datos/promociones";
import { db } from "@/db";
import { decodificarPedido, esEntrega, leerPara } from "@/lib/pedido-web";
import { exigirPermiso } from "@/lib/sesion";
import { pantallaSinCaja } from "./turno/sin-caja";
import { VentaRapida } from "./venta-rapida";

export default async function PaginaVentaRapida({
  searchParams,
}: PageProps<"/panel/caja">) {
  await exigirPermiso("venta:crear");
  // Un pedido armado en el sitio llega como enlace (ver lib/pedido-web).
  const { pedido, entrega, para } = await searchParams;
  const lineas = decodificarPedido(typeof pedido === "string" ? pedido : null);
  const pedidoWeb: PedidoWeb | null =
    lineas.length > 0
      ? {
          lineas,
          entrega: esEntrega(entrega) ? entrega : "retiro",
          para: leerPara(para),
        }
      : null;
  const sinCaja = await pantallaSinCaja();
  if (sinCaja)
    return (
      <>
        {pedidoWeb && <GuardarPedidoWeb pedido={pedidoWeb} />}
        {sinCaja}
      </>
    );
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
          pedidoWeb={pedidoWeb}
        />
      </div>
    </Escena>
  );
}
