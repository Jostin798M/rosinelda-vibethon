import { Fragment, type ReactNode } from "react";

/**
 * Texto escrito en Ajustes, dibujado sin HTML (todo pasa como texto de
 * React, así que nadie puede colar código). Reglas sencillas:
 * *palabra* se resalta, **palabra** va en negrita, «## Título» es un
 * subtítulo, «- algo» es una viñeta y una línea en blanco separa párrafos.
 */

/** *resaltado* en color (para títulos). */
export function Resaltado({
  texto,
  clase = "text-fucsia",
}: {
  texto: string;
  clase?: string;
}) {
  return (
    <>
      {texto.split(/(\*[^*]+\*)/g).map((parte, i) =>
        /^\*[^*]+\*$/.test(parte) ? (
          // biome-ignore lint/suspicious/noArrayIndexKey: el texto no cambia de orden.
          <em key={i} className={clase}>
            {parte.slice(1, -1)}
          </em>
        ) : (
          // biome-ignore lint/suspicious/noArrayIndexKey: el texto no cambia de orden.
          <Fragment key={i}>{parte}</Fragment>
        ),
      )}
    </>
  );
}

/** **negrita** dentro de un párrafo. */
function enLinea(texto: string): ReactNode {
  return texto.split(/(\*\*[^*]+\*\*)/g).map((parte, i) =>
    /^\*\*[^*]+\*\*$/.test(parte) ? (
      // biome-ignore lint/suspicious/noArrayIndexKey: el texto no cambia de orden.
      <strong key={i} className="font-semibold text-chocolate">
        {parte.slice(2, -2)}
      </strong>
    ) : (
      parte
    ),
  );
}

/** Identificador para el índice: «Qué datos recogemos» → «que-datos-recogemos». */
export function anclaDe(titulo: string) {
  return titulo
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Los subtítulos «## …» de un documento, para el índice. */
export function subtitulos(texto: string) {
  return texto
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => l.slice(3).trim());
}

/** Un documento entero (políticas). */
export function Documento({ texto }: { texto: string }) {
  const bloques = texto.split(/\n\s*\n/);
  return (
    <div className="space-y-5 text-lg leading-relaxed text-chocolate-700">
      {bloques.map((b, i) => {
        const lineas = b.split("\n").filter((l) => l.trim());
        const [primera = ""] = lineas;
        const clave = `${i}-${primera.slice(0, 20)}`;
        if (primera.startsWith("## ")) {
          const t = primera.slice(3).trim();
          return (
            <Fragment key={clave}>
              <h2
                id={anclaDe(t)}
                className="scroll-mt-28 pt-6 text-3xl font-black text-chocolate [font-variation-settings:'SOFT'_100]"
              >
                {t}
              </h2>
              {lineas.length > 1 && (
                <Documento texto={lineas.slice(1).join("\n")} />
              )}
            </Fragment>
          );
        }
        if (primera.startsWith("### "))
          return (
            <h3 key={clave} className="pt-2 text-xl font-bold text-chocolate">
              {primera.slice(4)}
            </h3>
          );
        if (lineas.every((l) => l.trim().startsWith("- ")))
          return (
            <ul key={clave} className="space-y-2.5">
              {lineas.map((l) => (
                <li key={l} className="flex gap-3">
                  <span
                    aria-hidden="true"
                    className="mt-[0.7em] size-2 shrink-0 rounded-full bg-fucsia"
                  />
                  <span>{enLinea(l.trim().slice(2))}</span>
                </li>
              ))}
            </ul>
          );
        return <p key={clave}>{enLinea(lineas.join(" "))}</p>;
      })}
    </div>
  );
}
