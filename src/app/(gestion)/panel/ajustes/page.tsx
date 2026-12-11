import { Escena } from "@/components/movimiento/escena";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCajas } from "@/datos/cajas";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { db } from "@/db";
import { formatearPorcentaje } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import { Cajas } from "./cajas";
import { CuentasBancarias } from "./cuentas-bancarias";
import { FormularioAjustes } from "./formulario-ajustes";

export const metadata = { title: "Ajustes" };

async function Contenido() {
  await exigirPermiso("ajustes:editar");
  const [a, cuentas, cajas] = await Promise.all([
    obtenerAjustes(db),
    listarCuentas(db),
    listarCajas(db),
  ]);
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
  return (
    <div className="space-y-10">
      <section
        aria-labelledby="titulo-cajas"
        className="grid gap-5 md:grid-cols-[14rem_1fr] md:gap-8"
      >
        <div>
          <h2 id="titulo-cajas" className="font-titulo text-xl">
            Cajas
          </h2>
          <p className="mt-1 text-sm text-chocolate-600">
            Los puntos de cobro del local. Cada cajero elige en cuál está y cada
            una se cuadra por separado.
          </p>
        </div>
        <Cajas cajas={cajas} />
      </section>
      <section
        aria-labelledby="titulo-cuentas"
        className="grid gap-5 md:grid-cols-[14rem_1fr] md:gap-8"
      >
        <div>
          <h2 id="titulo-cuentas" className="font-titulo text-xl">
            Cuentas para transferencias
          </h2>
          <p className="mt-1 text-sm text-chocolate-600">
            Caja las ve al cobrar con transferencia, listas para copiar y enviar
            al cliente.
          </p>
        </div>
        <CuentasBancarias cuentas={cuentas} />
      </section>
      <div className="border-t border-chocolate/10 pt-8">
        <FormularioAjustes valores={valores} />
      </div>
    </div>
  );
}

export default function Ajustes() {
  return (
    <Escena>
      <section className="max-w-4xl">
        <div className="entrada">
          <h1 className="text-4xl">Ajustes</h1>
          <p className="mt-2 mb-8 text-chocolate-600">
            Cajas, cuentas para transferencias, datos del local, impuestos y
            facturación.
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <Contenido />
        </div>
      </section>
    </Escena>
  );
}
