"use client";

import { useActionState, useId, useState } from "react";
import { Aviso, BotonGuardar, claseCampo } from "@/components/ui/formulario";
import { ESTADO_INICIAL } from "@/lib/acciones";
import {
  type ClaveTexto,
  GRUPOS_TEXTOS,
  type GrupoTextos,
  TEXTOS,
} from "@/lib/textos-sitio";
import { guardarTextosAccion } from "./acciones";
import { EditorDocumento } from "./editor-documento";

/** Bloques del formulario «Textos del sitio web». */
const BLOQUES: { titulo: string; descripcion: string; claves: ClaveTexto[] }[] =
  [
    {
      titulo: "Portada",
      descripcion: "Lo primero que se ve al entrar.",
      claves: ["fundacion", "portada.descripcion"],
    },
    {
      titulo: "Un poco de nosotros",
      descripcion: "La historia y los tres pilares.",
      claves: [
        "nosotros.titulo",
        "nosotros.parrafo",
        "nosotros.parrafo2",
        "pilar1.titulo",
        "pilar1.texto",
        "pilar2.titulo",
        "pilar2.texto",
        "pilar3.titulo",
        "pilar3.texto",
      ],
    },
    {
      titulo: "Cinta",
      descripcion: "La banda café que corre en la portada.",
      claves: ["cinta.frases"],
    },
  ];

/** Un texto con su botón para volver al original. */
function CampoTexto({
  clave,
  inicial,
  error,
}: {
  clave: ClaveTexto;
  inicial: string;
  error?: string;
}) {
  const id = useId();
  const d = TEXTOS[clave];
  const [valor, setValor] = useState(inicial);
  const cambiado = valor.trim() !== d.porDefecto;
  const largo =
    d.tipo === "documento" || d.tipo === "parrafo" || d.tipo === "lista";
  const ancho =
    d.tipo === "documento" || d.tipo === "parrafo" || d.tipo === "lista"
      ? "sm:col-span-2"
      : "";
  return (
    <div className={`space-y-1.5 ${ancho}`}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="block text-sm font-semibold">
          {d.etiqueta}
        </label>
        {cambiado && (
          <button
            type="button"
            onClick={() => setValor(d.porDefecto)}
            className="text-xs font-semibold text-fucsia-700 hover:underline"
          >
            Volver al original
          </button>
        )}
      </div>
      {d.tipo === "documento" ? (
        <EditorDocumento
          id={id}
          nombre={clave}
          etiqueta={d.etiqueta}
          valor={valor}
          cambiar={setValor}
        />
      ) : largo ? (
        <textarea
          id={id}
          name={clave}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          maxLength={d.max}
          rows={d.tipo === "lista" ? 6 : 3}
          aria-invalid={error ? true : undefined}
          className={`${claseCampo} h-auto py-3 leading-relaxed`}
        />
      ) : (
        <input
          id={id}
          name={clave}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          maxLength={d.max}
          inputMode={d.tipo === "anio" ? "numeric" : undefined}
          aria-invalid={error ? true : undefined}
          className={claseCampo}
        />
      )}
      {(error || "ayuda" in d) && (
        <p
          className={`text-sm ${error ? "text-fucsia-700" : "text-chocolate-600"}`}
        >
          {error ?? ("ayuda" in d ? d.ayuda : "")}
        </p>
      )}
    </div>
  );
}

/**
 * Formulario de los textos del sitio. Muestra el texto actual (el
 * cambiado o el original); si se deja igual al original o vacío, se
 * guarda como «sin cambios».
 */
export function FormularioTextos({
  grupo,
  cambiados,
}: {
  grupo: GrupoTextos;
  cambiados: Partial<Record<ClaveTexto, string>>;
}) {
  const [estado, accion] = useActionState(
    guardarTextosAccion.bind(null, grupo),
    ESTADO_INICIAL,
  );
  const inicial = (c: ClaveTexto) =>
    estado.valores?.[c] ?? cambiados[c] ?? TEXTOS[c].porDefecto;
  const bloques =
    grupo === "sitio"
      ? BLOQUES
      : [
          {
            titulo: "Políticas",
            descripcion: "Se ven tal como salen en el sitio.",
            claves: [...GRUPOS_TEXTOS.legales],
          },
        ];

  return (
    <form action={accion} noValidate className="space-y-8">
      {bloques.map((b) => (
        <fieldset
          key={b.titulo}
          className={`grid gap-5 border-t border-chocolate/10 pt-6 first-of-type:border-t-0 first-of-type:pt-0 ${grupo === "sitio" ? "md:grid-cols-[14rem_1fr] md:gap-8" : ""}`}
        >
          <legend className="contents">
            <span className="block">
              <span className="block font-titulo text-xl">{b.titulo}</span>
              <span className="mt-1 block text-sm text-chocolate-600">
                {b.descripcion}
              </span>
            </span>
          </legend>
          <div
            className={`grid gap-5 ${grupo === "sitio" ? "sm:grid-cols-2" : "gap-10"}`}
          >
            {b.claves.map((c) => (
              <CampoTexto
                key={`${c}-${estado.vez ?? 0}`}
                clave={c}
                inicial={inicial(c)}
                error={estado.errores?.[c]}
              />
            ))}
          </div>
        </fieldset>
      ))}
      <div className="sticky bottom-0 -mx-4 flex flex-col-reverse gap-3 border-t border-chocolate/10 bg-crema px-4 py-4 sm:flex-row sm:items-center sm:justify-between lg:static lg:mx-0 lg:border-0 lg:bg-transparent lg:px-0">
        <Aviso estado={estado} />
        <BotonGuardar>Guardar textos</BotonGuardar>
      </div>
    </form>
  );
}
