import { listarCajas } from "@/datos/cajas";
import { db } from "@/db";
import { turnoActual } from "@/lib/caja-actual";
import { obtenerSesion } from "@/lib/sesion";
import { ElegirCaja } from "./elegir-caja";

/**
 * Para las pantallas donde se cobra: si este dispositivo no tiene una caja
 * abierta, devuelve la pantalla para elegirla (o abrirla). Si la tiene,
 * devuelve null y la página sigue normal.
 */
export async function pantallaSinCaja() {
  if (await turnoActual()) return null;
  const [cajas, sesion] = await Promise.all([
    listarCajas(db, { soloActivas: true }),
    obtenerSesion(),
  ]);
  return (
    <section aria-labelledby="titulo-elegir-caja" className="entrada">
      <h2 id="titulo-elegir-caja" className="text-2xl">
        ¿En qué caja estás?
      </h2>
      <p className="mt-1 mb-6 max-w-2xl text-chocolate-600">
        Todo lo que cobres queda en esa caja. Si está libre, ábrela con el
        efectivo que tiene para dar vuelto. Una persona por caja.
      </p>
      <ElegirCaja cajas={cajas} yoId={sesion?.user.id} />
    </section>
  );
}
