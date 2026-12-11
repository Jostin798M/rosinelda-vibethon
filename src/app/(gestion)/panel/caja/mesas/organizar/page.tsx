import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { VOLVER } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { mesasParaOrganizar } from "@/datos/mesas";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { FilaDividida, FilaMesa, FilaQuitada, NuevaMesa } from "./organizar";

export const metadata = { title: "Organizar mesas" };

/** Administración: crear, renombrar, quitar, dividir y unir mesas. */
export default async function PaginaOrganizarMesas() {
  await exigirPermiso("mesas:gestionar");
  const { enUso, divididas, quitadas } = await mesasParaOrganizar(db);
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
        <h2 className="text-3xl">Organizar mesas</h2>
      </div>
      <p className="entrada mb-6 max-w-2xl text-chocolate-600 [--paso:1]">
        Una mesa grande se puede dividir en dos o tres más chicas cuando llegan
        grupos pequeños, y volver a unir cuando se desocupan. Quitar una mesa no
        borra sus cuentas anteriores.
      </p>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="entrada space-y-6 [--paso:2]">
          {divididas.length > 0 && (
            <section aria-labelledby="titulo-divididas" className="space-y-3">
              <h3 id="titulo-divididas" className="text-xl">
                Divididas
              </h3>
              <ul className="space-y-3">
                {divididas.map((m) => (
                  <FilaDividida key={m.id} mesa={m} />
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="titulo-en-uso" className="space-y-3">
            <h3 id="titulo-en-uso" className="text-xl">
              En uso{" "}
              <span className="font-sans text-sm text-chocolate-600">
                {enUso.length}
              </span>
            </h3>
            <ul className="grid gap-3 xl:grid-cols-2">
              {enUso.map((m) => (
                <FilaMesa key={`${m.id}-${m.nombre}-${m.capacidad}`} mesa={m} />
              ))}
            </ul>
          </section>
        </div>
        <aside className="entrada space-y-6 [--paso:3]">
          <NuevaMesa />
          {quitadas.length > 0 && (
            <section
              aria-labelledby="titulo-quitadas"
              className="rounded-3xl border border-chocolate/10 bg-papel p-5"
            >
              <h3 id="titulo-quitadas" className="text-xl">
                Quitadas
              </h3>
              <ul className="divide-y divide-chocolate/10">
                {quitadas.map((m) => (
                  <FilaQuitada key={m.id} mesa={m} />
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </Escena>
  );
}
