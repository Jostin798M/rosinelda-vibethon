import { Escena } from "@/components/movimiento/escena";
import { NOMBRE_ROL } from "@/components/panel/navegacion";
import { puede } from "@/lib/permisos";
import { exigirSesion } from "@/lib/sesion";
import { PanelCajero } from "./inicio/panel-cajero";
import { Refrescar } from "./inicio/refrescar";
import { TableroAdmin } from "./inicio/tablero-admin";

const fecha = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Guayaquil",
});

/**
 * Inicio del panel. Hay dos: administración ve las cifras de todo el
 * local; caja ve solo lo suyo y lo que necesita para atender (sin montos
 * del local, ni de otros cajeros, ni stock de bodega). Cada consulta del
 * panel de caja se filtra en el servidor por la persona en sesión.
 */
export default async function InicioPanel() {
  const { user } = await exigirSesion();
  const admin = puede(user.role, "resumen:local");
  const nombre = user.name.split(" ")[0];
  return (
    <Escena>
      <section className="max-w-7xl">
        <header className="mb-6">
          <p className="entrada text-sm text-chocolate-600 first-letter:uppercase">
            {fecha.format(new Date())}
          </p>
          <h1 className="entrada mt-1 text-4xl [--paso:1]">
            Hola, <em className="text-fucsia">{nombre}</em>
          </h1>
          <p className="entrada mt-2 text-chocolate-600 [--paso:2]">
            {admin
              ? "Así va Rosinelda en este momento. Se actualiza solo cada minuto; el detalle está en Informe."
              : `Entraste como ${NOMBRE_ROL[user.role ?? ""]?.toLowerCase() ?? user.role}. Esto es lo tuyo de hoy.`}
          </p>
        </header>
        {admin ? <TableroAdmin /> : <PanelCajero usuarioId={user.id} />}
        <Refrescar />
      </section>
    </Escena>
  );
}
