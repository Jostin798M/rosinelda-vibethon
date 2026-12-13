import { BandejaEntregas } from "@/components/caja/bandeja-entregas";
import { BandejaPedidosWeb } from "@/components/caja/bandeja-pedidos-web";
import { Pestanas } from "@/components/panel/pestanas";
import { listarCajas, resumenDeTurno } from "@/datos/cajas";
import { db } from "@/db";
import { turnoActual } from "@/lib/caja-actual";
import { exigirPermiso } from "@/lib/sesion";
import { BarraCaja } from "./turno/barra-caja";

export const metadata = { title: "Caja" };

/**
 * Caja: venta rápida (se cobra al momento) o cuentas por mesa (al final).
 * Antes de cobrar, el cajero dice en qué caja está y la abre con su
 * fondo (lo piden las páginas, ver pantallaSinCaja); todo lo que cobre
 * queda en esa caja.
 */
export default async function LayoutCaja({
  children,
}: {
  children: React.ReactNode;
}) {
  await exigirPermiso("venta:crear");
  const [cajas, t] = await Promise.all([
    listarCajas(db, { soloActivas: true }),
    turnoActual(),
  ]);
  const actual = cajas.find((c) => c.id === t?.cajaId && c.turno);

  const resumen = actual?.turno
    ? await resumenDeTurno(db, actual.turno.id)
    : null;
  return (
    <section className="max-w-7xl">
      <div className="entrada mb-6 space-y-5">
        <div>
          <h1 className="text-4xl">Caja</h1>
          <p className="mt-2 text-chocolate-600 max-sm:hidden">
            {actual?.turno
              ? "Venta rápida para cobrar al momento; Mesas para ir sumando y cobrar al final."
              : "Abre tu caja para empezar a cobrar."}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Pestanas
            etiqueta="Formas de atender"
            nombre="caja-pestana"
            pestanas={[
              { href: "/panel/caja", titulo: "Venta rápida" },
              // Mesas solo con una caja abierta: sin caja no hay dónde cobrar.
              ...(actual?.turno
                ? [
                    {
                      href: "/panel/caja/mesas",
                      titulo: "Mesas",
                      incluyeSubrutas: true,
                    },
                  ]
                : []),
            ]}
          />
          {actual?.turno && <BandejaPedidosWeb />}
          {actual?.turno && <BandejaEntregas />}
          {actual?.turno && resumen && (
            <BarraCaja
              caja={{ id: actual.id, nombre: actual.nombre }}
              turno={{
                abiertoPor: actual.turno.abiertoPor,
                abiertoEn: actual.turno.abiertoEn,
                ventas: resumen.ventas,
                movimientos: resumen.movimientos,
              }}
              cajas={cajas}
              cajon={{ ventas: resumen.ventas }}
            />
          )}
        </div>
      </div>
      {children}
    </section>
  );
}
