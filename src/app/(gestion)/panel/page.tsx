import { Escena } from "@/components/movimiento/escena";
import { NOMBRE_ROL } from "@/components/panel/navegacion";
import { PERIODOS_PANEL } from "@/datos/resumen";
import { puede } from "@/lib/permisos";
import { exigirSesion } from "@/lib/sesion";
import { PanelAdmin } from "./inicio/panel-admin";
import { PanelCajero } from "./inicio/panel-cajero";
import { Refrescar } from "./inicio/refrescar";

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
export default async function InicioPanel({
  searchParams,
}: {
  searchParams: Promise<{ periodo?: string }>;
}) {
  const { user } = await exigirSesion();
  const q = await searchParams;
  const periodo = PERIODOS_PANEL.find((p) => p === q.periodo) ?? "hoy";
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
              ? "Así va Rosinelda. Las cifras se actualizan solas cada minuto."
              : `Entraste como ${NOMBRE_ROL[user.role ?? ""]?.toLowerCase() ?? user.role}. Esto es lo tuyo de hoy.`}
          </p>
        </header>
        {admin ? (
          <PanelAdmin periodo={periodo} />
        ) : (
          <PanelCajero usuarioId={user.id} />
        )}
        <Refrescar />
      </section>
    </Escena>
  );
}
