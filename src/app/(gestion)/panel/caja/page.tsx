import { GuardarPedidoWeb, type PedidoWeb } from "@/components/caja/pedido-web";
import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { disponibilidadDeProductos } from "@/datos/disponibilidad";
import { notaDePedidoWeb, pedidoWebParaCaja } from "@/datos/pedidos-web";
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
  // Uno enviado desde el sitio llega con su clave (ver datos/pedidos-web).
  const { pedido, entrega, para, web } = await searchParams;
  const lineas = decodificarPedido(typeof pedido === "string" ? pedido : null);
  const guardado =
    typeof web === "string" ? await pedidoWebParaCaja(db, web) : null;
  const pedidoWeb: PedidoWeb | null = guardado
    ? {
        lineas: guardado.lineas.map(({ productoId, cantidad, sin }) => ({
          productoId,
          cantidad,
          ...(sin?.length ? { sin } : {}),
        })),
        entrega: guardado.entrega,
        para: guardado.programadaPara ? +guardado.programadaPara : null,
        webId: guardado.id,
        pago: guardado.metodoPago,
        nota: notaDePedidoWeb(guardado),
      }
    : lineas.length > 0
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
      {typeof web === "string" && !guardado && (
        <output className="entrada mb-5 block max-w-2xl rounded-2xl bg-amarillo/40 px-4 py-3 font-semibold">
          Ese pedido de la web ya se atendió (cobrado o rechazado).
        </output>
      )}
      <div className="entrada [--paso:1]">
        <VentaRapida
          // Cada pedido del sitio que se abre desde la bandeja vuelve a montar
          // la caja, para que se cargue aunque ya estuviera abierta.
          key={guardado ? guardado.clave : "caja"}
          productos={productos}
          ivaBp={ajustes.ivaBp}
          cuentas={cuentas}
          pedidoWeb={pedidoWeb}
        />
      </div>
    </Escena>
  );
}
