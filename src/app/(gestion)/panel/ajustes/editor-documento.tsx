"use client";

import { useEffect, useRef } from "react";

/** Datos del local que se pueden insertar con un botón. */
const DATOS = [
  { clave: "nombre", etiqueta: "Nombre del local" },
  { clave: "razonSocial", etiqueta: "Razón social" },
  { clave: "ruc", etiqueta: "RUC" },
  { clave: "direccion", etiqueta: "Dirección" },
  { clave: "ciudad", etiqueta: "Ciudad" },
  { clave: "whatsapp", etiqueta: "WhatsApp" },
  { clave: "contacto", etiqueta: "Cómo contactarnos" },
] as const;
const ETIQUETA = Object.fromEntries(
  DATOS.map((d) => [d.clave, d.etiqueta]),
) as Record<string, string>;

const escapar = (t: string) =>
  t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const CHIP =
  "rounded-md bg-fucsia-50 px-1.5 py-0.5 text-[0.9em] font-semibold text-fucsia-700";

/** Texto en línea → HTML del editor (negrita y datos del local). */
function enLineaAHtml(t: string) {
  return escapar(t)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\{(\w+)\}/g, (todo, k: string) =>
      ETIQUETA[k]
        ? `<span data-dato="${k}" contenteditable="false" class="${CHIP}">${ETIQUETA[k]}</span>`
        : todo,
    );
}

/** Lo guardado → HTML del editor. */
function aHtml(texto: string) {
  return texto
    .split(/\n\s*\n/)
    .map((b) => {
      const ls = b.split("\n").filter((l) => l.trim());
      if (ls.length === 0) return "";
      const out: string[] = [];
      let lista: string[] = [];
      const cerrar = () => {
        if (lista.length) out.push(`<ul>${lista.join("")}</ul>`);
        lista = [];
      };
      for (const l of ls) {
        if (l.startsWith("- ")) {
          lista.push(`<li>${enLineaAHtml(l.slice(2))}</li>`);
          continue;
        }
        cerrar();
        if (l.startsWith("## "))
          out.push(`<h2>${enLineaAHtml(l.slice(3))}</h2>`);
        else out.push(`<p>${enLineaAHtml(l)}</p>`);
      }
      cerrar();
      return out.join("");
    })
    .join("");
}

/** Contenido en línea de un nodo del editor → texto guardado. */
function enLinea(n: Node): string {
  let s = "";
  for (const h of Array.from(n.childNodes)) {
    if (h.nodeType === Node.TEXT_NODE)
      s += (h.textContent ?? "").replace(/\n/g, " ");
    else if (h instanceof HTMLElement) {
      if (h.dataset.dato) s += `{${h.dataset.dato}}`;
      else if (h.tagName === "BR") s += " ";
      else if (h.tagName === "STRONG" || h.tagName === "B") {
        const dentro = enLinea(h).trim();
        if (dentro) s += `**${dentro}**`;
      } else s += enLinea(h);
    }
  }
  return s.replace(/ /g, " ");
}

/** HTML del editor → texto guardado (títulos, viñetas, párrafos). */
function aTexto(raiz: HTMLElement) {
  const bloques: string[] = [];
  const recorrer = (n: Node) => {
    for (const h of Array.from(n.childNodes)) {
      if (h.nodeType === Node.TEXT_NODE) {
        const t = h.textContent?.trim();
        if (t) bloques.push(t);
        continue;
      }
      if (!(h instanceof HTMLElement)) continue;
      const tag = h.tagName;
      if (/^H[1-6]$/.test(tag)) {
        const t = enLinea(h).replace(/\*\*/g, "").trim();
        if (t) bloques.push(`## ${t}`);
      } else if (tag === "UL" || tag === "OL") {
        const items = Array.from(h.querySelectorAll(":scope > li"))
          .map((li) => enLinea(li).trim())
          .filter(Boolean)
          .map((t) => `- ${t}`);
        if (items.length) bloques.push(items.join("\n"));
      } else if (
        (tag === "DIV" || tag === "P") &&
        h.querySelector(
          ":scope > h1,:scope > h2,:scope > h3,:scope > ul,:scope > p,:scope > div",
        )
      ) {
        recorrer(h);
      } else {
        const t = enLinea(h).trim();
        if (t) bloques.push(t);
      }
    }
  };
  recorrer(raiz);
  return bloques.join("\n\n");
}

const boton =
  "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-sm font-semibold text-chocolate-700 transition-colors hover:bg-crema-300/60";

/**
 * Editor de una política como un procesador de texto: lo que se ve es lo
 * que sale en el sitio. Botones para título de sección, negrita y
 * viñetas, y para insertar un dato del local (que se completa solo con
 * lo de Ajustes). Por dentro se guarda en un formato simple de texto.
 */
export function EditorDocumento({
  id,
  nombre,
  etiqueta,
  valor,
  cambiar,
}: {
  id: string;
  nombre: string;
  etiqueta: string;
  valor: string;
  cambiar: (v: string) => void;
}) {
  const editor = useRef<HTMLDivElement>(null);
  const ultimo = useRef<string | null>(null);

  // Solo se redibuja si el valor cambió desde fuera (p. ej. «Volver al
  // original»), no mientras se escribe: así no salta el cursor.
  useEffect(() => {
    const el = editor.current;
    if (!el || valor === ultimo.current) return;
    el.innerHTML = aHtml(valor);
    ultimo.current = valor;
  }, [valor]);

  const emitir = () => {
    const el = editor.current;
    if (!el) return;
    const t = aTexto(el);
    ultimo.current = t;
    cambiar(t);
  };

  const orden = (cmd: string, arg?: string) => {
    editor.current?.focus();
    document.execCommand(cmd, false, arg);
    emitir();
  };

  const titulo = () => {
    const actual = document.queryCommandValue("formatBlock").toLowerCase();
    orden("formatBlock", actual === "h2" ? "p" : "h2");
  };

  const insertar = (clave: string) =>
    orden(
      "insertHTML",
      `<span data-dato="${clave}" contenteditable="false" class="${CHIP}">${ETIQUETA[clave]}</span>&nbsp;`,
    );

  return (
    <div className="space-y-2">
      <div
        role="toolbar"
        aria-label={`Formato de ${etiqueta}`}
        className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-xl border border-chocolate/15 bg-papel p-1 shadow-sm"
      >
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={titulo}
          className={boton}
        >
          <span aria-hidden="true" className="font-titulo text-base font-black">
            T
          </span>
          Título de sección
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => orden("bold")}
          className={boton}
        >
          <span aria-hidden="true" className="font-black">
            B
          </span>
          Negrita
        </button>
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => orden("insertUnorderedList")}
          className={boton}
        >
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-current"
          />
          Viñetas
        </button>
        <label className="ml-auto">
          <span className="sr-only">Insertar un dato del local</span>
          <select
            value=""
            onMouseDown={() => editor.current?.focus()}
            onChange={(e) => e.target.value && insertar(e.target.value)}
            className="h-9 rounded-lg border-0 bg-transparent px-2 text-sm font-semibold text-chocolate-700 hover:bg-crema-300/60"
          >
            <option value="">Insertar dato del local…</option>
            {DATOS.map((d) => (
              <option key={d.clave} value={d.clave}>
                {d.etiqueta}
              </option>
            ))}
          </select>
        </label>
      </div>
      {/* biome-ignore lint/a11y/useSemanticElements: un textarea no permite negrita ni títulos. */}
      <div
        ref={editor}
        id={id}
        role="textbox"
        aria-multiline="true"
        aria-label={etiqueta}
        tabIndex={0}
        contentEditable
        suppressContentEditableWarning
        onInput={emitir}
        onBlur={emitir}
        onPaste={(e) => {
          // Se pega solo el texto, sin los estilos de Word o de la web.
          e.preventDefault();
          document.execCommand(
            "insertText",
            false,
            e.clipboardData.getData("text/plain"),
          );
        }}
        className="min-h-96 max-h-[44rem] space-y-4 overflow-y-auto rounded-xl border border-chocolate/20 bg-papel px-6 py-5 text-[16px] leading-relaxed text-chocolate-700 outline-none focus:border-fucsia-700 focus:ring-2 focus:ring-fucsia/20 [&_h2]:pt-3 [&_h2]:font-titulo [&_h2]:text-2xl [&_h2]:font-black [&_h2]:text-chocolate [&_strong]:font-semibold [&_strong]:text-chocolate [&_b]:font-semibold [&_b]:text-chocolate [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-6 [&_li]:marker:text-fucsia"
      />
      <input type="hidden" name={nombre} value={valor} />
      <p className="text-sm text-chocolate-600">
        Escribe como en Word. Selecciona un texto y toca un botón para darle
        formato. Las etiquetas fucsias (como «Cómo contactarnos») se completan
        solas con los datos de Ajustes.
      </p>
    </div>
  );
}
