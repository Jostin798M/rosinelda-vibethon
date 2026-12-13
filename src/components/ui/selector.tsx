"use client";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
/**
 * Selector propio en lugar del <select> del navegador: se ve igual en
 * todos los equipos, respeta el modo oscuro y, si hay varias opciones,
 * trae un buscador (sin importar tildes ni mayúsculas).
 *
 * La lista se abre en la capa superior (Popover API), así no la recorta
 * un diálogo ni un contenedor con scroll. Teclado: flechas, Inicio/Fin,
 * Enter para elegir y Esc para cerrar; escribir sobre el botón cerrado
 * abre la lista ya buscando.
 */
import { cerrarAlDesplazar } from "./colocar-junto";

export type OpcionSelector = {
  valor: string;
  texto: string;
  /** Texto secundario a la derecha (precio, stock…). También se busca. */
  detalle?: string;
  /** Encabezado bajo el que se agrupa. */
  grupo?: string;
  deshabilitada?: boolean;
};

type Props = {
  opciones: readonly OpcionSelector[];
  /** id del botón, para un <label htmlFor>. */
  id?: string;
  /** Nombre del campo oculto que se envía con el formulario. */
  nombre?: string;
  /** Si no hay <label>, el nombre accesible del botón. */
  etiqueta?: string;
  /** Controlado. */
  valor?: string;
  /** No controlado: el valor con el que empieza. */
  valorInicial?: string;
  alCambiar?: (valor: string) => void;
  placeholder?: string;
  /** Buscador: por defecto aparece con más de 6 opciones. */
  conBuscador?: boolean;
  invalido?: boolean;
  className?: string;
};

const normalizar = (t: string) =>
  t
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function Selector({
  opciones,
  id,
  nombre,
  etiqueta,
  valor,
  valorInicial = "",
  alCambiar,
  placeholder = "Elige…",
  conBuscador,
  invalido,
  className = "",
}: Props) {
  const propio = useId();
  const idBoton = id ?? `${propio}-boton`;
  const idLista = `${propio}-lista`;
  const [interno, setInterno] = useState(valorInicial);
  const actual = valor ?? interno;
  const elegida = opciones.find((o) => o.valor === actual);

  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const buscador = useRef<HTMLInputElement>(null);
  const lista = useRef<HTMLDivElement>(null);
  const [abierto, setAbierto] = useState(false);
  const [texto, setTexto] = useState("");
  const [activa, setActiva] = useState(0);
  const buscar = conBuscador ?? opciones.length > 6;

  const visibles = useMemo(() => {
    const q = normalizar(texto.trim());
    if (!q) return opciones;
    return opciones.filter((o) =>
      normalizar(`${o.texto} ${o.detalle ?? ""} ${o.grupo ?? ""}`).includes(q),
    );
  }, [opciones, texto]);

  const habilitadas = visibles.filter((o) => !o.deshabilitada);

  const colocar = useCallback(() => {
    const b = boton.current?.getBoundingClientRect();
    const p = panel.current;
    if (!b || !p) return;
    cerrarAlDesplazar(p);
    const alto = Math.min(p.scrollHeight, 320);
    const abajo = window.innerHeight - b.bottom;
    const arriba = abajo < alto + 12 && b.top > abajo;
    p.style.left = `${Math.max(8, Math.min(b.left, window.innerWidth - b.width - 8))}px`;
    p.style.width = `${b.width}px`;
    p.style.top = arriba ? "" : `${b.bottom + 6}px`;
    p.style.bottom = arriba ? `${window.innerHeight - b.top + 6}px` : "";
  }, []);

  const abrir = (busqueda = "") => {
    setTexto(busqueda);
    const i = opciones.findIndex((o) => o.valor === actual);
    setActiva(Math.max(0, i));
    setAbierto(true);
  };
  const cerrar = (devolverFoco = true) => {
    setAbierto(false);
    if (devolverFoco) boton.current?.focus();
  };

  // Mostrar/ocultar en la capa superior.
  useLayoutEffect(() => {
    const p = panel.current;
    if (!p) return;
    if (abierto) {
      if (!p.matches(":popover-open")) p.showPopover();
      colocar();
      // Sin mover la página: si se moviera, el panel se cerraría solo
      // (se cierra al desplazar, como un select) en botones al fondo.
      (buscar ? buscador.current : lista.current)?.focus({
        preventScroll: true,
      });
    } else if (p.matches(":popover-open")) {
      p.hidePopover();
    }
  }, [abierto, buscar, colocar]);

  // Al bajar la página o cambiar el tamaño, se cierra (como un select).
  // Un movimiento pequeño (el navegador acomoda la vista al enfocar, o el
  // dedo tiembla) solo reacomoda el panel: si no, en un botón al fondo de
  // la pantalla se cerraba en cuanto se abría.
  const yAlAbrir = useRef(0);
  useEffect(() => {
    if (abierto) yAlAbrir.current = window.scrollY;
  }, [abierto]);
  useEffect(() => {
    if (!abierto) return;
    const alMover = (e: Event) => {
      if (panel.current?.contains(e.target as Node)) return;
      const pagina = e.target === document || e.type === "resize";
      if (pagina && Math.abs(window.scrollY - yAlAbrir.current) < 32) {
        colocar();
        return;
      }
      cerrar(false);
    };
    window.addEventListener("scroll", alMover, true);
    window.addEventListener("resize", alMover);
    return () => {
      window.removeEventListener("scroll", alMover, true);
      window.removeEventListener("resize", alMover);
    };
  });

  // Mantener visible la opción activa.
  useEffect(() => {
    if (!abierto) return;
    // Se desplaza solo la lista (scrollIntoView movería también la página).
    const l = lista.current;
    const o = l?.querySelector<HTMLElement>(`[data-indice="${activa}"]`);
    if (!l || !o) return;
    if (o.offsetTop < l.scrollTop) l.scrollTop = o.offsetTop;
    else if (o.offsetTop + o.offsetHeight > l.scrollTop + l.clientHeight)
      l.scrollTop = o.offsetTop + o.offsetHeight - l.clientHeight;
  }, [activa, abierto]);

  // Tras filtrar, la activa es la primera que coincide.
  // biome-ignore lint/correctness/useExhaustiveDependencies: solo al escribir
  useEffect(() => {
    setActiva(0);
  }, [texto]);

  const elegir = (o: OpcionSelector) => {
    if (o.deshabilitada) return;
    if (valor === undefined) setInterno(o.valor);
    alCambiar?.(o.valor);
    cerrar();
  };

  const alTeclear = (e: React.KeyboardEvent) => {
    const n = habilitadas.length;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiva((a) => (n ? (a + 1) % n : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiva((a) => (n ? (a - 1 + n) % n : 0));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiva(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiva(Math.max(0, n - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      const o = habilitadas[activa];
      if (o) elegir(o);
    } else if (e.key === "Escape") {
      e.preventDefault();
      cerrar();
    } else if (e.key === "Tab") {
      cerrar(false);
    }
  };

  const idOpcion = (o: OpcionSelector) => `${propio}-op-${o.valor}`;
  const activaOpcion = habilitadas[activa];
  let grupoAnterior: string | undefined;

  return (
    <>
      {nombre && <input type="hidden" name={nombre} value={actual} />}
      <button
        ref={boton}
        id={idBoton}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={abierto}
        aria-controls={idLista}
        aria-label={etiqueta}
        aria-invalid={invalido || undefined}
        onClick={() => (abierto ? cerrar() : abrir())}
        onKeyDown={(e) => {
          if (abierto) return;
          if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
            e.preventDefault();
            abrir();
          } else if (buscar && e.key.length === 1 && !e.ctrlKey && !e.metaKey) {
            e.preventDefault();
            abrir(e.key);
          }
        }}
        className={`selector-boton group flex h-12 w-full items-center gap-2 rounded-xl border border-chocolate/20 bg-papel px-4 text-left text-base outline-none transition-colors hover:border-chocolate/40 focus-visible:border-fucsia-700 focus-visible:ring-2 focus-visible:ring-fucsia/20 aria-expanded:border-fucsia-700 aria-[invalid=true]:border-fucsia-700 ${className}`}
      >
        <span
          className={`min-w-0 flex-1 truncate ${elegida ? "" : "text-chocolate-600/70"}`}
        >
          {elegida?.texto ?? placeholder}
        </span>
        {elegida?.detalle && (
          <span className="shrink-0 text-sm text-chocolate-600 tabular-nums max-sm:hidden">
            {elegida.detalle}
          </span>
        )}
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          className="size-4 shrink-0 text-chocolate-600 transition-transform duration-200 group-aria-expanded:rotate-180"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m5 7.5 5 5 5-5" />
        </svg>
      </button>

      <div
        ref={panel}
        popover="auto"
        onToggle={(e) => {
          if ((e as unknown as ToggleEvent).newState === "closed" && abierto)
            setAbierto(false);
        }}
        className="selector-panel m-0 overflow-hidden rounded-2xl border border-chocolate/10 bg-papel p-0 text-chocolate shadow-[0_18px_40px_-16px_rgb(61_28_12/0.45)]"
        style={{ position: "fixed", inset: "auto" }}
      >
        {buscar && (
          <div className="border-b border-chocolate/10 p-2">
            <input
              ref={buscador}
              type="search"
              role="combobox"
              aria-label="Buscar"
              aria-expanded={abierto}
              aria-controls={idLista}
              aria-activedescendant={
                activaOpcion ? idOpcion(activaOpcion) : undefined
              }
              aria-autocomplete="list"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={alTeclear}
              placeholder="Buscar…"
              className="h-10 w-full rounded-lg bg-crema px-3 text-base outline-none placeholder:text-chocolate-600/70 focus:ring-2 focus:ring-fucsia/20"
            />
          </div>
        )}
        <div
          ref={lista}
          id={idLista}
          role="listbox"
          tabIndex={-1}
          aria-labelledby={idBoton}
          aria-activedescendant={
            !buscar && activaOpcion ? idOpcion(activaOpcion) : undefined
          }
          onKeyDown={buscar ? undefined : alTeclear}
          // Solo la lista con buscador (puede ser larga) tiene scroll propio.
          className={`relative p-1.5 outline-none ${buscar ? "max-h-72 overflow-y-auto overscroll-contain" : ""}`}
        >
          {visibles.length === 0 && (
            <p className="px-3 py-3 text-sm text-chocolate-600">
              Nada coincide con «{texto}».
            </p>
          )}
          {visibles.map((o) => {
            const indice = habilitadas.indexOf(o);
            const encabezado =
              o.grupo && o.grupo !== grupoAnterior ? o.grupo : null;
            grupoAnterior = o.grupo;
            const marcada = o.valor === actual;
            return (
              <div key={o.valor} role="none">
                {encabezado && (
                  <p
                    aria-hidden="true"
                    className="px-3 pt-2.5 pb-1 text-xs font-semibold tracking-wide text-chocolate-600 uppercase"
                  >
                    {encabezado}
                  </p>
                )}
                <div
                  id={idOpcion(o)}
                  role="option"
                  aria-selected={marcada}
                  aria-disabled={o.deshabilitada || undefined}
                  data-indice={indice >= 0 ? indice : undefined}
                  data-activa={indice === activa || undefined}
                  onPointerMove={() => indice >= 0 && setActiva(indice)}
                  onClick={() => elegir(o)}
                  // El teclado lo maneja la lista o el buscador
                  // (aria-activedescendant), no cada opción.
                  onKeyDown={alTeclear}
                  tabIndex={-1}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-3 py-2.5 text-[0.95rem] aria-disabled:cursor-not-allowed aria-disabled:opacity-40 aria-selected:font-semibold data-activa:bg-fucsia-50 data-activa:text-fucsia-700"
                >
                  <span className="min-w-0 flex-1 truncate">{o.texto}</span>
                  {o.detalle && (
                    <span className="shrink-0 text-sm text-chocolate-600 tabular-nums">
                      {o.detalle}
                    </span>
                  )}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 20 20"
                    className={`size-4 shrink-0 ${marcada ? "" : "invisible"}`}
                    fill="none"
                    stroke="currentColor"
                    strokeWidth={2.2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m4.5 10.5 3.5 3.5 7.5-8" />
                  </svg>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </>
  );
}
