import Link from "next/link";
import { redirect } from "next/navigation";
import { Escena } from "@/components/movimiento/escena";
import { Flecha } from "@/components/ui/flecha";
import { resumenDeTurno } from "@/datos/cajas";
import { db } from "@/db";
import { turnoActual } from "@/lib/caja-actual";
import { exigirPermiso } from "@/lib/sesion";
import { soloHora } from "../formato";
import { CerrarCaja } from "./cerrar-caja";

export const metadata = { title: "Cerrar caja" };

export default async function PaginaCerrarCaja() {
  await exigirPermiso("venta:crear");
  const turno = await turnoActual();
  if (!turno) redirect("/panel/caja");
  const r = await resumenDeTurno(db, turno.id);
  return (
    <Escena>
      <section className="max-w-5xl">
        <div className="entrada mb-8">
          <Link
            href="/panel/caja"
            className="text-sm font-semibold text-chocolate-600 hover:text-chocolate"
          >
            <Flecha direccion="izquierda" className="mr-1" />
            Volver a caja
          </Link>
          <h1 className="mt-2 text-4xl">Cerrar {r.caja}</h1>
          <p className="mt-2 text-chocolate-600">
            Abierta por {r.abiertoPor} a las {soloHora.format(r.abiertoEn)} ·{" "}
            {r.ventas === 1 ? "1 venta" : `${r.ventas} ventas`}
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <CerrarCaja
            turnoId={r.id}
            caja={r.caja}
            fondoCentavos={r.fondoCentavos}
            efectivoCentavos={r.efectivoCentavos}
            entradasCentavos={r.entradasCentavos}
            salidasCentavos={r.salidasCentavos}
            esperadoCentavos={r.esperadoCentavos}
            tarjeta={{ centavos: r.tarjetaCentavos, ventas: r.tarjetaVentas }}
            transferencia={{
              centavos: r.transferenciaCentavos,
              ventas: r.transferenciaVentas,
            }}
          />
        </div>
      </section>
    </Escena>
  );
}
