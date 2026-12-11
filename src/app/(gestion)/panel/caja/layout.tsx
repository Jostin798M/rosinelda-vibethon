import { Pestanas } from "@/components/panel/pestanas";
import {
  cajerosParaIntercambio,
  listarCajas,
  resumenDeTurno,
} from "@/datos/cajas";
import { db } from "@/db";
import { turnoActual } from "@/lib/caja-actual";
import { exigirPermiso } from "@/lib/sesion";
import { BarraCaja } from "./turno/barra-caja";
import { ResumenVendido } from "./turno/resumen-vendido";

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
  const { user } = await exigirPermiso("venta:crear");
  const [cajas, t] = await Promise.all([
    listarCajas(db, { soloActivas: true }),
    turnoActual(),
  ]);
  const actual = cajas.find((c) => c.id === t?.cajaId && c.turno);

  const [resumen, companeros] = actual?.turno
    ? await Promise.all([
        resumenDeTurno(db, actual.turno.id),
        cajerosParaIntercambio(db, user.id),
      ])
    : [null, null];
  return (
    <section className="max-w-7xl">
      <div className="entrada mb-6 space-y-5">
        <div>
          <h1 className="text-4xl">Caja</h1>
          <p className="mt-2 text-chocolate-600 max-sm:hidden">
            Venta rápida para cobrar al momento; Mesas para ir sumando y cobrar
            al final.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Pestanas
            etiqueta="Formas de atender"
            nombre="caja-pestana"
            pestanas={[
              { href: "/panel/caja", titulo: "Venta rápida" },
              {
                href: "/panel/caja/mesas",
                titulo: "Mesas",
                incluyeSubrutas: true,
              },
            ]}
          />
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
              companeros={companeros}
            />
          )}
        </div>
        {actual?.turno && resumen && (
          <ResumenVendido
            caja={actual.nombre}
            r={resumen}
            yo={
              resumen.cajeros.length > 1
                ? (resumen.cajeros.find((c) => c.usuarioId === user.id) ?? {
                    ventas: 0,
                    totalCentavos: 0,
                  })
                : null
            }
          />
        )}
      </div>
      {children}
    </section>
  );
}
