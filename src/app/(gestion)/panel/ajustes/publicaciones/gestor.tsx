"use client";

import Image from "next/image";
import { useActionState, useState, useTransition } from "react";
import { CampoImagen, reducir } from "@/components/ui/campo-imagen";
import { Aviso, claseCampo } from "@/components/ui/formulario";
import {
  MAXIMO_FOTOS_GALERIA,
  PUBLICACIONES_EN_SITIO,
  type Red,
  type TipoPublicacion,
} from "@/db/esquema";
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
  tipo: TipoPublicacion;
  imagenes: string[] | null;
  texto: string | null;
  publicadaEn: Date;
  activa: boolean;
};

const NOMBRE_TIPO: Record<TipoPublicacion, string> = {
  foto: "Foto",
  video: "Video",
  galeria: "Galería",
  historia: "Historia",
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
  const activas = publicaciones.filter((p) => p.activa).length;
  const [enlace, setEnlace] = useState("");
  const [leyendo, leer] = useTransition();
  const [vista, setVista] = useState<{
    imagenOrigen: string | null;
    texto: string;
    fecha: string;
    tipo: TipoPublicacion;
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
      if (r.ok) {
        setVista({
          imagenOrigen: r.vista.imagenOrigen,
          texto: r.vista.texto ?? "",
          fecha: r.vista.publicadaEn
            ? diaDeEcuador(new Date(r.vista.publicadaEn))
            : diaDeEcuador(),
          tipo: r.vista.tipo,
        });
        if (r.vista.aviso) setAviso(r.vista.aviso);
      } else {
        setAviso(r.mensaje);
        // Igual se puede publicar subiendo la imagen a mano.
        setVista({
          imagenOrigen: null,
          texto: "",
          fecha: diaDeEcuador(),
          tipo: r.tipo ?? "foto",
        });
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
              // La miniatura de la red no se muestra aquí (sus servidores no
              // están permitidos en el sitio): se descarga al publicar.
              <div className="grid aspect-square w-full place-items-center rounded-2xl border-2 border-dashed border-chocolate/15 bg-crema-200/60 p-5 text-center">
                <div className="space-y-2">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="mx-auto size-9 text-fucsia-700"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="4" width="18" height="16" rx="3" />
                    <circle cx="9" cy="10" r="2" />
                    <path d="m21 16-5-5-8 9" />
                  </svg>
                  <p className="text-sm font-semibold">Imagen encontrada</p>
                  <p className="text-sm text-chocolate-600">
                    Se toma de la publicación al publicar
                    {vista.tipo === "video" ? " (la portada del video)" : ""}.
                  </p>
                </div>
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
                pegar
                ayuda="En la publicación: clic derecho en la imagen › «Copiar imagen», y aquí Ctrl+V."
              />
            )}
            <div className="space-y-4">
              <fieldset className="space-y-1.5">
                <legend className="text-sm font-semibold">Qué es</legend>
                <div className="flex flex-wrap gap-2">
                  {(["foto", "video", "galeria"] as const).map((t) => (
                    <label
                      key={t}
                      className="cursor-pointer rounded-full border-2 border-chocolate/15 px-4 py-2 text-sm font-semibold has-checked:border-fucsia-700 has-checked:bg-fucsia-700 has-checked:text-white has-focus-visible:outline-2"
                    >
                      <input
                        type="radio"
                        name="tipo"
                        value={t}
                        checked={vista.tipo === t}
                        onChange={() => setVista({ ...vista, tipo: t })}
                        className="sr-only"
                      />
                      {NOMBRE_TIPO[t]}
                    </label>
                  ))}
                </div>
                {vista.tipo === "video" && (
                  <p className="text-sm text-chocolate-600">
                    En el sitio sale la portada con un botón de reproducir que
                    abre el video en la red.
                  </p>
                )}
              </fieldset>
              {vista.tipo === "galeria" && <FotosExtra />}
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
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="font-titulo text-2xl">En el sitio</h3>
          <p className="text-sm text-chocolate-600">
            Se muestran las {PUBLICACIONES_EN_SITIO} más recientes activas
            {activas > PUBLICACIONES_EN_SITIO &&
              ` · ${activas - PUBLICACIONES_EN_SITIO} activas quedan fuera`}
          </p>
        </div>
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
          {NOMBRE_RED[p.red]}
          {p.tipo !== "foto" &&
            ` · ${NOMBRE_TIPO[p.tipo]}${p.imagenes?.length ? ` de ${p.imagenes.length + 1}` : ""}`}{" "}
          ·{" "}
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

/**
 * Las demás fotos de una galería: la vista previa de las redes solo trae
 * la primera. Se reducen en el navegador para que todas quepan en un envío.
 */
function FotosExtra() {
  const [vistas, setVistas] = useState<string[]>([]);
  const [preparando, setPreparando] = useState(false);
  const [aviso, setAviso] = useState<string | null>(null);
  const maximo = MAXIMO_FOTOS_GALERIA - 1;

  async function alElegir(e: React.ChangeEvent<HTMLInputElement>) {
    const elegidas = [...(e.target.files ?? [])];
    setAviso(
      elegidas.length > maximo
        ? `Se usan las primeras ${maximo}: una galería lleva hasta ${MAXIMO_FOTOS_GALERIA} fotos.`
        : null,
    );
    setPreparando(true);
    const lista = new DataTransfer();
    for (const f of elegidas.slice(0, maximo))
      lista.items.add(await reducir(f).catch(() => f));
    e.target.files = lista.files;
    for (const u of vistas) URL.revokeObjectURL(u);
    setVistas([...lista.files].map((f) => URL.createObjectURL(f)));
    setPreparando(false);
  }

  return (
    <div className="space-y-1.5">
      <label htmlFor="otras-pub" className="block text-sm font-semibold">
        Las demás fotos de la galería
      </label>
      <input
        id="otras-pub"
        name="otras"
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif"
        multiple
        onChange={alElegir}
        className="block w-full text-sm file:mr-3 file:h-10 file:rounded-full file:border-0 file:bg-chocolate/10 file:px-4 file:font-semibold"
      />
      <p className="text-sm text-chocolate-600">
        {preparando
          ? "Preparando fotos…"
          : (aviso ??
            `La primera ya está arriba. Elige hasta ${maximo} más, en orden.`)}
      </p>
      {vistas.length > 0 && (
        <ul className="flex flex-wrap gap-2">
          {vistas.map((u, i) => (
            <li key={u}>
              {/* biome-ignore lint/performance/noImgElement: vista local antes de subir. */}
              <img
                src={u}
                alt={`Foto ${i + 2} de la galería`}
                className="size-16 rounded-xl object-cover"
              />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
