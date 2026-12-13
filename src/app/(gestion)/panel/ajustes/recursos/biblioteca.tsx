"use client";

import { upload } from "@vercel/blob/client";
import Image from "next/image";
import { useRef, useState, useTransition } from "react";
import { reducir } from "@/components/ui/campo-imagen";
import type { TipoRecurso } from "@/db/esquema";
import type { EstadoAccion } from "@/lib/acciones";
import {
  CARPETA_RECURSOS,
  LISTA_LUGARES,
  LUGARES,
  type Lugar,
  MAXIMO_VIDEO,
  TIPOS_VIDEO,
} from "@/lib/recursos-sitio";
import { aSlug } from "@/lib/texto";
import {
  asignarRecursoAccion,
  borrarRecursoAccion,
  registrarRecursoAccion,
} from "./acciones";

export type Recurso = {
  id: number;
  tipo: TipoRecurso;
  url: string;
  nombre: string;
  bytes: number;
};

const peso = (b: number) =>
  b > 1024 * 1024
    ? `${(b / 1024 / 1024).toFixed(1).replace(".", ",")} MB`
    : `${Math.max(1, Math.round(b / 1024))} KB`;

function Vista({
  tipo,
  url,
  className = "",
}: {
  tipo: TipoRecurso;
  url: string | null;
  className?: string;
}) {
  if (!url)
    return (
      <div
        className={`grid place-items-center bg-crema-300/50 text-sm text-chocolate-600 ${className}`}
      >
        Original
      </div>
    );
  return tipo === "video" ? (
    <video
      src={url}
      muted
      loop
      playsInline
      autoPlay
      className={`object-cover ${className}`}
    />
  ) : (
    <div className={`relative ${className}`}>
      <Image src={url} alt="" fill sizes="16rem" className="object-cover" />
    </div>
  );
}

/**
 * Imágenes y videos del sitio: cada lugar muestra lo que tiene y
 * «Cambiar» abre un selector como el de Drive, con lo ya subido y la
 * opción de subir un archivo nuevo (directo a Vercel Blob).
 */
export function Biblioteca({
  recursos,
  elegidos,
  originales,
}: {
  recursos: Recurso[];
  elegidos: Partial<Record<Lugar, string>>;
  /** Lo que se ve si no se elige nada (puede no haber vista previa). */
  originales: Partial<Record<Lugar, string>>;
}) {
  const [abierto, setAbierto] = useState<Lugar | null>(null);
  const [aviso, setAviso] = useState<EstadoAccion | null>(null);
  const [enCurso, hacer] = useTransition();

  const asignar = (lugar: Lugar, id: number | null) =>
    hacer(async () => {
      const r = await asignarRecursoAccion(lugar, id);
      setAviso(r);
      if (r.ok) setAbierto(null);
    });

  return (
    <div className="space-y-6">
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {LISTA_LUGARES.map((l) => {
          const d = LUGARES[l];
          const actual = elegidos[l] ?? null;
          return (
            <li
              key={l}
              className="overflow-hidden rounded-2xl bg-papel shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
            >
              <div className="relative">
                <Vista
                  tipo={d.tipo}
                  url={actual ?? originales[l] ?? null}
                  className="aspect-[4/3] w-full"
                />
                <span
                  className={`absolute top-2 left-2 rounded-full px-3 py-1 text-xs font-semibold shadow ${actual ? "bg-fucsia-700 text-white" : "bg-papel/95 text-chocolate"}`}
                >
                  {actual ? "Elegida por ti" : "Original"}
                </span>
              </div>
              <div className="space-y-2 p-4">
                <p className="font-semibold">{d.etiqueta}</p>
                <p className="text-sm text-chocolate-600">
                  {"ayuda" in d
                    ? d.ayuda
                    : actual
                      ? "La que elegiste."
                      : "La que sale hoy en el sitio."}
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setAbierto(l)}
                    className="h-10 rounded-full bg-fucsia-700 px-4 text-sm font-semibold text-white"
                  >
                    Cambiar
                  </button>
                  {actual && (
                    <button
                      type="button"
                      disabled={enCurso}
                      onClick={() => asignar(l, null)}
                      className="h-10 rounded-full px-4 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
                    >
                      Volver al original
                    </button>
                  )}
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {aviso?.mensaje && (
        <output
          className={`block rounded-2xl px-4 py-3 text-sm font-semibold ${aviso.ok ? "bg-verde/15 text-verde" : "bg-rojo/10 text-rojo"}`}
        >
          {aviso.mensaje}
        </output>
      )}

      {abierto && (
        <Selector
          lugar={abierto}
          recursos={recursos.filter((r) => r.tipo === LUGARES[abierto].tipo)}
          actual={elegidos[abierto] ?? null}
          ocupado={enCurso}
          elegir={(id) => asignar(abierto, id)}
          cerrar={() => setAbierto(null)}
          avisar={setAviso}
        />
      )}
    </div>
  );
}

/** Ventana para elegir de la biblioteca o subir algo nuevo. */
function Selector({
  lugar,
  recursos,
  actual,
  ocupado,
  elegir,
  cerrar,
  avisar,
}: {
  lugar: Lugar;
  recursos: Recurso[];
  actual: string | null;
  ocupado: boolean;
  elegir: (id: number) => void;
  cerrar: () => void;
  avisar: (e: EstadoAccion) => void;
}) {
  const d = LUGARES[lugar];
  const dialogo = useRef<HTMLDialogElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const [subiendo, setSubiendo] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);
  const [borrando, borrar] = useTransition();

  const subir = async (archivo: File) => {
    setError(null);
    const esVideo = d.tipo === "video";
    if (esVideo && !(TIPOS_VIDEO as readonly string[]).includes(archivo.type))
      return setError("El video debe ser MP4 o WebM.");
    if (!esVideo && !archivo.type.startsWith("image/"))
      return setError("Elige una imagen (JPG, PNG o WebP).");
    if (esVideo && archivo.size > MAXIMO_VIDEO)
      return setError("El video pesa más de 60 MB. Elige uno más corto.");
    try {
      setSubiendo(0);
      const listo = esVideo ? archivo : await reducir(archivo);
      const base = aSlug(archivo.name.replace(/\.[^.]+$/, "")) || d.tipo;
      const ext = esVideo
        ? archivo.type === "video/webm"
          ? "webm"
          : "mp4"
        : listo.type === "image/webp"
          ? "webp"
          : "jpg";
      const blob = await upload(`${CARPETA_RECURSOS}/${base}.${ext}`, listo, {
        access: "public",
        handleUploadUrl: "/api/recursos",
        contentType: listo.type,
        multipart: esVideo,
        onUploadProgress: (p) => setSubiendo(Math.round(p.percentage)),
      });
      const r = await registrarRecursoAccion({
        tipo: d.tipo,
        url: blob.url,
        nombre: archivo.name,
        bytes: listo.size,
      });
      if (!r.ok) return setError(r.mensaje);
      if (r.id) elegir(r.id);
    } catch {
      setError("No se pudo subir. Revisa tu conexión e inténtalo de nuevo.");
    } finally {
      setSubiendo(null);
    }
  };

  return (
    <dialog
      ref={(el) => {
        dialogo.current = el;
        if (el && !el.open) el.showModal();
      }}
      onClose={cerrar}
      aria-label={`Cambiar ${d.etiqueta.toLowerCase()}`}
      className="m-auto w-[min(100%-2rem,56rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
    >
      <div className="flex max-h-[85dvh] flex-col">
        <div className="flex items-center justify-between gap-4 border-b border-chocolate/10 px-6 py-4">
          <h2 className="text-2xl">{d.etiqueta}</h2>
          <button
            type="button"
            onClick={() => dialogo.current?.close()}
            className="h-10 rounded-full px-4 text-sm font-semibold hover:bg-crema-300/60"
          >
            Cerrar
          </button>
        </div>
        <div className="space-y-6 overflow-y-auto p-6">
          {/* Subir nuevo: arrastrar o tocar */}
          <button
            type="button"
            disabled={subiendo !== null}
            onClick={() => entrada.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setEncima(true);
            }}
            onDragLeave={() => setEncima(false)}
            onDrop={(e) => {
              e.preventDefault();
              setEncima(false);
              const f = e.dataTransfer.files[0];
              if (f) subir(f);
            }}
            className={`flex w-full flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${encima ? "border-fucsia-700 bg-fucsia-50" : "border-chocolate/20 hover:border-chocolate/40"}`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="size-8 text-fucsia-700"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.7}
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M4.5 15v3.5a1.5 1.5 0 0 0 1.5 1.5h12a1.5 1.5 0 0 0 1.5-1.5V15" />
            </svg>
            {subiendo !== null ? (
              <span className="w-full max-w-xs space-y-2">
                <span className="block font-semibold">
                  Subiendo… {subiendo} %
                </span>
                <span className="block h-2 overflow-hidden rounded-full bg-chocolate/10">
                  <span
                    className="block h-full rounded-full bg-fucsia-700 transition-[width]"
                    style={{ width: `${subiendo}%` }}
                  />
                </span>
              </span>
            ) : (
              <>
                <span className="font-semibold">
                  Subir {d.tipo === "video" ? "un video" : "una imagen"} desde
                  tu computador o celular
                </span>
                <span className="text-sm text-chocolate-600">
                  Toca aquí o arrastra el archivo.{" "}
                  {d.tipo === "video"
                    ? "MP4 o WebM, hasta 60 MB."
                    : "Se reduce sola para que cargue rápido."}
                </span>
              </>
            )}
          </button>
          <input
            ref={entrada}
            type="file"
            hidden
            accept={d.tipo === "video" ? TIPOS_VIDEO.join(",") : "image/*"}
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (f) subir(f);
            }}
          />
          {error && (
            <p className="rounded-2xl bg-rojo/10 px-4 py-3 text-sm font-semibold text-rojo">
              {error}
            </p>
          )}

          {/* Biblioteca */}
          <section className="space-y-3">
            <h3 className="font-semibold">
              {d.tipo === "video" ? "Videos subidos" : "Imágenes subidas"}
              {recursos.length > 0 ? ` (${recursos.length})` : ""}
            </h3>
            {recursos.length === 0 ? (
              <p className="text-sm text-chocolate-600">
                Todavía no hay{" "}
                {d.tipo === "video" ? "videos subidos" : "imágenes subidas"}.
              </p>
            ) : (
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {recursos.map((r) => {
                  const enUso = r.url === actual;
                  return (
                    <li key={r.id} className="group relative">
                      <button
                        type="button"
                        disabled={ocupado}
                        onClick={() => elegir(r.id)}
                        aria-label={`Usar ${r.nombre}`}
                        className={`block w-full overflow-hidden rounded-xl text-left ring-offset-2 ring-offset-crema transition-shadow ${enUso ? "ring-4 ring-fucsia-700" : "hover:ring-2 hover:ring-chocolate/30"}`}
                      >
                        <Vista
                          tipo={r.tipo}
                          url={r.url}
                          className="aspect-square w-full"
                        />
                        <span className="block truncate px-1 pt-1.5 text-xs font-semibold">
                          {r.nombre}
                        </span>
                        <span className="block px-1 text-xs text-chocolate-600">
                          {enUso ? "En uso" : peso(r.bytes)}
                        </span>
                      </button>
                      {!enUso && (
                        <button
                          type="button"
                          disabled={borrando}
                          onClick={() => {
                            if (confirm(`¿Borrar «${r.nombre}»?`))
                              borrar(async () =>
                                avisar(await borrarRecursoAccion(r.id)),
                              );
                          }}
                          aria-label={`Borrar ${r.nombre}`}
                          className="absolute top-1.5 right-1.5 grid size-8 place-items-center rounded-full bg-papel/90 text-rojo opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100 max-sm:opacity-100"
                        >
                          <svg
                            aria-hidden="true"
                            viewBox="0 0 20 20"
                            className="size-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.8}
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          >
                            <path d="M3.5 5.5h13M8 5.5V4h4v1.5M5 5.5l.8 11h8.4l.8-11" />
                          </svg>
                        </button>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </dialog>
  );
}
