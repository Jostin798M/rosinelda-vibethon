import { eq } from "drizzle-orm";
import { connection } from "next/server";
import { obtenerAjustes } from "@/datos/ajustes";

type Ajustes = Awaited<ReturnType<typeof obtenerAjustes>>;

import { type ClaveTexto, rellenar, TEXTOS } from "@/datos/textos-sitio";
import { db } from "@/db";
import { textoSitio } from "@/db/esquema";
import { Goteo } from "./goteo";
import { Marco } from "./marco";
import { anclaDe, Documento, subtitulos } from "./texto";

/** Datos del local que se rellenan en las políticas ({nombre}, {contacto}…). */
export function datosParaPoliticas(local: Ajustes) {
  const wa = local.whatsapp ? `+${local.whatsapp.replace(/^\+/, "")}` : null;
  // «a correo o por WhatsApp al …», con lo que haya en Ajustes.
  const contacto =
    local.correo && wa
      ? `a ${local.correo} o por WhatsApp al ${wa}`
      : wa
        ? `por WhatsApp al ${wa}`
        : local.correo
          ? `a ${local.correo}`
          : "en el local";
  return {
    contacto,
    nombre: local.nombre,
    razonSocial: local.razonSocial,
    ruc: local.ruc,
    direccion: local.direccion,
    ciudad: local.ciudad,
    correo: local.correo,
    whatsapp: wa,
    telefono: local.telefono,
  };
}

/**
 * Página de una política (privacidad o términos): franja fucsia con
 * goteo, índice que acompaña la lectura en el computador y el texto que
 * administración escribe en Ajustes, con los datos del local rellenados.
 */
export async function PaginaLegal({
  clave,
  antes,
  resaltado,
}: {
  clave: Extract<ClaveTexto, `legal.${string}`>;
  /** Título: «Política de» + «privacidad» resaltado. */
  antes: string;
  resaltado: string;
}) {
  await connection();
  const [local, [guardado]] = await Promise.all([
    obtenerAjustes(db),
    db.select().from(textoSitio).where(eq(textoSitio.clave, clave)),
  ]);
  const texto = rellenar(
    guardado?.valor ?? TEXTOS[clave].porDefecto,
    datosParaPoliticas(local),
  );
  const indice = subtitulos(texto);
  const fecha = guardado?.actualizadoEn ?? null;

  return (
    <Marco local={local}>
      <div className="bg-fucsia-fondo text-leche">
        <div className="mx-auto max-w-6xl px-5 pt-10 pb-4">
          <h1 className="palabra text-[clamp(2.6rem,7vw,5.2rem)] leading-none font-black [font-variation-settings:'SOFT'_100,'WONK'_1]">
            {antes} <em className="text-amarillo">{resaltado}</em>
          </h1>
          <p className="palabra mt-4 text-lg text-leche/90 [--i:2]">
            {fecha
              ? `Actualizada el ${fecha.toLocaleDateString("es-EC", { day: "numeric", month: "long", year: "numeric", timeZone: "America/Guayaquil" })}.`
              : "Versión provisional: texto base que el local debe revisar con su asesoría legal."}
          </p>
        </div>
      </div>
      <Goteo
        variante={7}
        color="var(--color-fucsia-fondo)"
        className="-mt-px"
      />

      <div className="mx-auto grid max-w-6xl gap-12 px-5 pt-6 pb-24 lg:grid-cols-[15rem_minmax(0,1fr)]">
        {indice.length > 2 && (
          <nav aria-label="En esta página" className="max-lg:hidden">
            <div className="sticky top-28">
              <p className="mb-3 text-sm font-semibold tracking-[0.15em] text-fucsia-texto uppercase">
                En esta página
              </p>
              <ol className="space-y-2 border-l-2 border-chocolate/10">
                {indice.map((t) => (
                  <li key={t}>
                    <a
                      href={`#${anclaDe(t)}`}
                      className="-ml-0.5 block border-l-2 border-transparent pl-4 text-chocolate-600 transition-colors hover:border-fucsia hover:text-chocolate"
                    >
                      {t}
                    </a>
                  </li>
                ))}
              </ol>
            </div>
          </nav>
        )}
        <article className="max-w-[68ch]">
          <Documento texto={texto} />
        </article>
      </div>
    </Marco>
  );
}
