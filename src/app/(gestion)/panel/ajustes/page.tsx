import Link from "next/link";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { AVANZAR } from "@/components/movimiento/tipos";
import { Flecha } from "@/components/ui/flecha";
import { obtenerAjustes } from "@/datos/ajustes";
import { listarCajas } from "@/datos/cajas";
import { listarCuentas } from "@/datos/cuentas-bancarias";
import { db } from "@/db";
import { formatearPorcentaje } from "@/lib/dinero";
import { exigirPermiso } from "@/lib/sesion";
import PaginaLocal from "./local/page";
import {
  IconoAjuste,
  SECCIONES_AJUSTES,
  type SeccionAjustes,
} from "./secciones";

/**
 * Portada de Ajustes. En el celular es el menú: cada sección con un
 * resumen de cómo está. En el computador muestra la primera sección.
 */
export default async function Ajustes() {
  await exigirPermiso("ajustes:editar");
  const [a, cajas, cuentas] = await Promise.all([
    obtenerAjustes(db),
    listarCajas(db),
    listarCuentas(db),
  ]);
  const cuantas = (n: number, uno: string, varios: string) =>
    n === 1 ? `1 ${uno}` : `${n} ${varios}`;
  const resumen: Record<SeccionAjustes, string> = {
    local: `${a.nombre} · ${a.ciudad}`,
    contacto: a.whatsapp
      ? `WhatsApp ${a.whatsapp}`
      : (a.telefono ?? "Sin teléfono"),
    cajas: `${cuantas(cajas.filter((c) => c.activa).length, "activa", "activas")} · ${cuantas(cajas.filter((c) => c.turno).length, "abierta", "abiertas")}`,
    transferencias: cuantas(
      cuentas.filter((c) => c.activa).length,
      "cuenta activa",
      "cuentas activas",
    ),
    impuestos: `IVA ${formatearPorcentaje(a.ivaBp)} · RUC ${a.ruc}`,
    sitio: "Portada, «Nosotros» y frases",
    recursos: "Video de portada y fotos",
    publicaciones: "Instagram, Facebook y TikTok",
    legales: "Privacidad y términos y condiciones",
  };
  return (
    <>
      {/* En el computador el submenú de la izquierda ya lista las
          secciones: se abre directo la primera, sin repetirlas en
          tarjetas. En el celular, las tarjetas son el menú. */}
      <div className="max-lg:hidden">
        <PaginaLocal />
      </div>
      <div className="lg:hidden">
        <Escena>
          <h1 className="entrada mb-6 text-4xl">Ajustes</h1>
          <ul className="grid gap-2 sm:grid-cols-2">
            {SECCIONES_AJUSTES.map((s, i) => (
              <li key={s.slug} className="entrada" style={paso(i + 1)}>
                <Link
                  href={`/panel/ajustes/${s.slug}`}
                  transitionTypes={AVANZAR}
                  className="tarjeta-viva flex h-full items-center gap-4 rounded-2xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
                >
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-fucsia-50 text-fucsia-700">
                    <IconoAjuste seccion={s.slug} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{s.titulo}</span>
                    <span className="block truncate text-sm text-chocolate-600">
                      {resumen[s.slug]}
                    </span>
                  </span>
                  <Flecha className="text-chocolate-600" />
                </Link>
              </li>
            ))}
          </ul>
        </Escena>
      </div>
    </>
  );
}
