import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { NOMBRE_ROL } from "@/components/panel/navegacion";
import { exigirSesion } from "@/lib/sesion";

const fecha = new Intl.DateTimeFormat("es-EC", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "America/Guayaquil",
});

async function Saludo() {
  const { user } = await exigirSesion();
  const nombre = user.name.split(" ")[0];
  return (
    <>
      <p className="entrada text-sm text-chocolate-600 first-letter:uppercase">
        {fecha.format(new Date())}
      </p>
      <h1 className="entrada mt-1 text-4xl [--paso:1]">
        Hola, <em className="text-fucsia">{nombre}</em>
      </h1>
      <p className="entrada mt-2 text-chocolate-600 [--paso:2]">
        Entraste como {NOMBRE_ROL[user.role ?? ""]?.toLowerCase() ?? user.role}.
      </p>
    </>
  );
}

export default function InicioPanel() {
  return (
    <Escena>
      <section className="max-w-3xl">
        <div>
          <Suspense
            fallback={
              <div
                aria-hidden
                className="h-24 w-72 animate-pulse rounded-2xl bg-crema-300/60"
              />
            }
          >
            <Saludo />
          </Suspense>
        </div>
        <div className="entrada [--paso:3]">
          <p className="mt-10 max-w-prose text-chocolate-600">
            El punto de venta, el inventario y las cifras del día aparecerán
            aquí a medida que se construyan los módulos.
          </p>
        </div>
      </section>
    </Escena>
  );
}
