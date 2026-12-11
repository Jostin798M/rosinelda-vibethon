import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { db } from "@/db";
import { formatearPorcentaje } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import { FormularioAjustes } from "./formulario-ajustes";

export const metadata = { title: "Ajustes" };

async function Contenido() {
  await exigirPermiso("ajustes:editar");
  const a = await obtenerAjustes(db);
  // El formulario trabaja con texto; el IVA se muestra como porcentaje.
  const valores: Record<string, string> = {
    nombre: a.nombre,
    eslogan: a.eslogan ?? "",
    direccion: a.direccion,
    referencia: a.referencia ?? "",
    ciudad: a.ciudad,
    telefono: a.telefono ?? "",
    whatsapp: a.whatsapp ?? "",
    correo: a.correo ?? "",
    horario: a.horario ?? "",
    mapaConsulta: a.mapaConsulta ?? "",
    latitud: a.latitud?.toString() ?? "",
    longitud: a.longitud?.toString() ?? "",
    facebookUrl: a.facebookUrl ?? "",
    instagramUrl: a.instagramUrl ?? "",
    tiktokUrl: a.tiktokUrl ?? "",
    iva: formatearPorcentaje(a.ivaBp).replace(/\s*%$/, ""),
    razonSocial: a.razonSocial,
    ruc: a.ruc,
    establecimiento: a.establecimiento,
    puntoEmision: a.puntoEmision,
  };
  return <FormularioAjustes valores={valores} />;
}

export default function Ajustes() {
  return (
    <Escena>
      <section className="max-w-4xl">
        <div className="entrada">
          <h1 className="text-4xl">Ajustes</h1>
          <p className="mt-2 mb-8 text-chocolate-600">
            Datos del local, impuestos y facturación.
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <Suspense
            fallback={
              <div
                aria-hidden
                className="h-96 animate-pulse rounded-2xl bg-crema-300/60"
              />
            }
          >
            <Contenido />
          </Suspense>
        </div>
      </section>
    </Escena>
  );
}
