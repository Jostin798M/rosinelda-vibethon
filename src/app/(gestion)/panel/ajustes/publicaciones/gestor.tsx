"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { CampoImagen } from "@/components/ui/campo-imagen";
import { Aviso, claseCampo } from "@/components/ui/formulario";
import type { Red } from "@/db/esquema";
import { ESTADO_INICIAL } from "@/lib/acciones";
import { diaDeEcuador } from "@/lib/fechas";
import {
  activarPublicacionAccion,
  publicarAccion,
  quitarPublicacionAccion,
  vistaPreviaAccion,
} from "./acciones";

export type PublicacionPanel = {
  id: number;
  red: Red;
  url: string;
  imagenUrl: string;
  texto: string | null;
  publicadaEn: Date;
  activa: boolean;
};

const NOMBRE_RED: Record<Red, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
};

const botonPrincipal =
  "inline-flex h-12 items-center justify-center rounded-full bg-fucsia-700 px-6 font-semibold text-white transition-opacity disabled:opacity-60";

/**
 * Agregar una publicación de redes con solo su enlace: se lee la vista
 * previa (imagen y texto), se puede retocar el texto y se publica. Si la
 * red no deja leerla, se sube la imagen a mano.
 */
export function GestorPublicaciones({
  publicaciones,
}: {
  publicaciones: PublicacionPanel[];
}) {
  const [enlace, setEnlace] = useState("");
  const [leyendo, leer] = useTransition();
  const [vista, setVista] = useState<{
    imagenOrigen: string | null;
    texto: string;
    fecha: string;
  } | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [estado, publicar, publicando] = useActionState(
    async (p: typeof ESTADO_INICIAL, f: FormData) => {
      const r = await publicarAccion(p, f);
      if (r.ok) {
        setVista(null);
        setEnlace("");
      }
      return r;
    },
    ESTADO_INICIAL,
  );

  const traer = () =>
    leer(async () => {
      setAviso(null);
      const r = await vistaPreviaAccion(enlace);
      if (r.ok)
        setVista({
          imagenOrigen: r.vista.imagenOrigen,
          texto: r.vista.texto ?? "",
          fecha: r.vista.publicadaEn
            ? diaDeEcuador(new Date(r.vista.publicadaEn))
            : diaDeEcuador(),
        });
      else {
        setAviso(r.mensaje);
        // Igual se puede publicar subiendo la imagen a mano.
        setVista({ imagenOrigen: null, texto: "", fecha: diaDeEcuador() });
      }
    });

  return (
    <div className="space-y-10">
      <form
        action={publicar}
        className="space-y-5 rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:p-6"
      >
        <div className="space-y-1.5">
          <label htmlFor="enlace-pub" className="block text-sm font-semibold">
            Enlace de la publicación
          </label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              id="enlace-pub"
              name="url"
              type="url"
              inputMode="url"
              value={enlace}
              onChange={(e) => {
                setEnlace(e.target.value);
                setVista(null);
                setAviso(null);
              }}
              placeholder="https://www.instagram.com/p/…"
              className={claseCampo}
            />
            <button
              type="button"
              disabled={!enlace.trim() || leyendo}
              onClick={traer}
              className="h-12 shrink-0 rounded-full border-2 border-chocolate/15 px-5 font-semibold transition-colors hover:border-chocolate/40 disabled:opacity-50"
            >
              {leyendo ? "Buscando…" : "Traer publicación"}
            </button>
          </div>
          <p className="text-sm text-chocolate-600">
            En la app de Instagram, Facebook o TikTok toca «Compartir» › «Copiar
            enlace» y pégalo aquí.
          </p>
        </div>

        {aviso && (
          <p className="rounded-2xl bg-amarillo/30 px-4 py-3 text-sm">
            {aviso}
          </p>
        )}

        {vista && (
          <div className="grid gap-5 sm:grid-cols-[14rem_1fr]">
            {vista.imagenOrigen ? (
              <div className="space-y-2">
                {/* biome-ignore lint/performance/noImgElement: vista previa de otra web, aún sin copiar. */}
                <img
                  src={vista.imagenOrigen}
                  alt="Imagen de la publicación"
                  referrerPolicy="no-referrer"
                  className="aspect-square w-full rounded-2xl object-cover"
                />
                <input
                  type="hidden"
                  name="imagenOrigen"
                  value={vista.imagenOrigen}
                />
              </div>
            ) : (
              <CampoImagen
                actual={null}
                etiqueta="Imagen"
                ayuda="La de la publicación."
              />
            )}
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="texto-pub"
                  className="block text-sm font-semibold"
                >
                  Texto
                </label>
                <textarea
                  id="texto-pub"
                  name="texto"
                  rows={5}
                  maxLength={600}
                  value={vista.texto}
                  onChange={(e) =>
                    setVista({ ...vista, texto: e.target.value })
                  }
                  className={`${claseCampo} h-auto py-3 leading-relaxed`}
                />
              </div>
              <div className="space-y-1.5">
                <label
                  htmlFor="fecha-pub"
                  className="block text-sm font-semibold"
                >
                  Fecha
                </label>
                <input
                  id="fecha-pub"
                  name="fecha"
                  type="date"
                  value={vista.fecha}
                  onChange={(e) =>
                    setVista({ ...vista, fecha: e.target.value })
                  }
                  className={`${claseCampo} sm:w-56`}
                />
              </div>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <Aviso estado={estado} />
                <button
                  type="submit"
                  disabled={publicando}
                  className={botonPrincipal}
                >
                  {publicando ? "Publicando…" : "Publicar en el sitio"}
                </button>
              </div>
            </div>
          </div>
        )}
        {!vista && estado.ok && <Aviso estado={estado} />}
      </form>

      <section className="space-y-4">
        <h3 className="font-titulo text-2xl">En el sitio</h3>
        {publicaciones.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-8 text-center text-chocolate-600">
            Todavía no hay publicaciones.
          </p>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {publicaciones.map((p) => (
              <Tarjeta key={p.id} p={p} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Tarjeta({ p }: { p: PublicacionPanel }) {
  const [enCurso, hacer] = useTransition();
  return (
    <li
      className={`overflow-hidden rounded-2xl bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08)] ${p.activa ? "" : "opacity-60"}`}
    >
      <div className="relative aspect-[4/3]">
        <Image
          src={p.imagenUrl}
          alt=""
          fill
          sizes="(min-width: 1280px) 22rem, 50vw"
          className="object-cover"
        />
        <span className="absolute top-2 left-2 rounded-full bg-papel/90 px-3 py-1 text-xs font-semibold">
          {NOMBRE_RED[p.red]} ·{" "}
          {p.publicadaEn.toLocaleDateString("es-EC", {
            day: "numeric",
            month: "short",
            timeZone: "America/Guayaquil",
          })}
        </span>
      </div>
      <div className="space-y-3 p-4">
        <p className="line-clamp-3 text-sm text-chocolate-700">
          {p.texto ?? "Sin texto"}
        </p>
        <div className="flex flex-wrap gap-2">
          <a
            href={p.url}
            target="_blank"
            rel="noopener"
            className="h-9 rounded-full px-3 text-sm leading-9 font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Ver original
          </a>
          <button
            type="button"
            disabled={enCurso}
            onClick={() =>
              hacer(() => activarPublicacionAccion(p.id, !p.activa))
            }
            className="h-9 rounded-full border border-chocolate/15 px-3 text-sm font-semibold hover:border-chocolate/40"
          >
            {p.activa ? "Ocultar" : "Mostrar"}
          </button>
          <button
            type="button"
            disabled={enCurso}
            onClick={() => {
              if (confirm("¿Quitar esta publicación del sitio?"))
                hacer(() => quitarPublicacionAccion(p.id));
            }}
            className="ml-auto h-9 rounded-full px-3 text-sm font-semibold text-rojo hover:bg-rojo/10"
          >
            Quitar
          </button>
        </div>
      </div>
    </li>
  );
}
