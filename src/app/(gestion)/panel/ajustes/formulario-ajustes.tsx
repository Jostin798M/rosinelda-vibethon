"use client";

import { useActionState } from "react";
import {
  Aviso,
  BotonGuardar,
  Campo,
  Seccion,
} from "@/components/ui/formulario";
import { SelectorMapa } from "@/components/ui/selector-mapa";
import type { SeccionFormulario } from "@/datos/ajustes";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { guardarAjustesAccion } from "./acciones";

export type ValoresAjustes = Record<string, string>;

/** El formulario de una sección de Ajustes: guarda solo sus campos. */
export function FormularioAjustes({
  seccion,
  valores,
}: {
  seccion: SeccionFormulario;
  valores: ValoresAjustes;
}) {
  const [estado, accion] = useActionState(
    guardarAjustesAccion.bind(null, seccion),
    ESTADO_INICIAL,
  );
  const c = (nombre: string) => ({
    nombre,
    estado,
    defaultValue: valores[nombre] ?? "",
  });

  return (
    <form action={accion} noValidate className="space-y-8">
      {seccion === "local" && (
        <>
          <Seccion titulo="Datos del local">
            <Campo etiqueta="Nombre" required {...c("nombre")} />
            <Campo etiqueta="Eslogan" {...c("eslogan")} />
            <Campo
              etiqueta="Dirección"
              required
              className="sm:col-span-2"
              {...c("direccion")}
            />
            <Campo
              etiqueta="Referencia"
              ayuda="Cómo encontrarlo: «frente al parque…»"
              {...c("referencia")}
            />
            <Campo etiqueta="Ciudad" required {...c("ciudad")} />
            <Campo
              etiqueta="Horario"
              className="sm:col-span-2"
              {...c("horario")}
            />
          </Seccion>
          <Seccion
            titulo="Mapa"
            descripcion="Dónde está el local. El botón «Cómo llegar» del sitio lleva a este punto."
          >
            <SelectorMapa
              latitud={valores.latitud ?? ""}
              longitud={valores.longitud ?? ""}
              ciudad={valores.ciudad || "Ibarra"}
            />
            <Campo
              etiqueta="Nombre en el mapa (opcional)"
              ayuda="Lo que sale junto al pin, por ejemplo «Rosinelda Heladería»."
              className="sm:col-span-2"
              {...c("mapaConsulta")}
            />
          </Seccion>
        </>
      )}
      {seccion === "contacto" && (
        <Seccion titulo="Contacto">
          <Campo etiqueta="Teléfono" type="tel" {...c("telefono")} />
          <Campo
            etiqueta="WhatsApp"
            type="tel"
            ayuda="Con código de país: 593…"
            {...c("whatsapp")}
          />
          <Campo
            etiqueta="Correo"
            type="email"
            className="sm:col-span-2"
            {...c("correo")}
          />
          <Campo
            etiqueta="Facebook"
            type="url"
            placeholder="https://"
            {...c("facebookUrl")}
          />
          <Campo
            etiqueta="Instagram"
            type="url"
            placeholder="https://"
            {...c("instagramUrl")}
          />
          <Campo
            etiqueta="TikTok"
            type="url"
            placeholder="https://"
            {...c("tiktokUrl")}
          />
        </Seccion>
      )}
      {seccion === "impuestos" && (
        <>
          <Seccion
            titulo="Impuestos"
            descripcion="Se aplica a cada venta nueva. Las ventas pasadas conservan el IVA con el que se hicieron."
          >
            <Campo
              etiqueta="IVA"
              sufijo="%"
              inputMode="decimal"
              required
              {...c("iva")}
            />
          </Seccion>
          <Seccion
            titulo="Facturación"
            descripcion="Datos de demostración: la facturación es simulada y no se envía al SRI."
          >
            <Campo
              etiqueta="Razón social"
              required
              className="sm:col-span-2"
              {...c("razonSocial")}
            />
            <Campo
              etiqueta="RUC"
              inputMode="numeric"
              maxLength={13}
              required
              {...c("ruc")}
            />
            <div className="grid grid-cols-2 gap-4">
              <Campo
                etiqueta="Establecimiento"
                inputMode="numeric"
                maxLength={3}
                required
                {...c("establecimiento")}
              />
              <Campo
                etiqueta="Punto de emisión"
                inputMode="numeric"
                maxLength={3}
                required
                {...c("puntoEmision")}
              />
            </div>
          </Seccion>
        </>
      )}

      <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-3 border-t border-chocolate/10 bg-crema px-4 py-4 sm:flex-row sm:items-center sm:justify-between lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0">
        <Aviso estado={estado} />
        <BotonGuardar>Guardar ajustes</BotonGuardar>
      </div>
    </form>
  );
}
