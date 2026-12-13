"use client";

import Image from "next/image";
import { useDeferredValue, useRef, useState, useTransition } from "react";
import {
  pedirReposicionAccion,
  type RespuestaReposicion,
} from "@/app/(gestion)/panel/caja/reposicion-accion";
import { PRIMERAS, useListaCompleta } from "@/components/movimiento/progresivo";
import { claseCampo } from "@/components/ui/formulario";
import type {
  EstadoDisponibilidad,
  IngredienteCaja,
} from "@/datos/disponibilidad";
import { formatearDolares } from "@/lib/dinero";
import {
  POCAS_PORCIONES,
  repartirUnidades,
  textoDeGrupo,
} from "@/lib/faltantes";
import { PARTES_DE_HELADO } from "@/lib/partes-helado";
import { coincideBusqueda } from "@/lib/texto";
import { ArmadorHelado } from "./armador";
import { DibujoHelado } from "./dibujo-helado";

export type ProductoCaja = {
  id: number;
  nombre: string;
  precioCentavos: number;
  imagenUrl: string | null;
  categoriaId: number;
  categoria: string;
  categoriaSlug: string;
  porciones: number;
  estado: EstadoDisponibilidad;
  /** El insumo que se acaba primero (por qué está agotado o quedan pocas). */
  limitante?: string | null;
  /** Si hoy tiene promoción: precioCentavos ya es el de promoción. */
  precioNormalCentavos?: number;
  promocion?: { id: number; titulo: string; etiqueta: string | null } | null;
  /** Ingredientes de la receta con lo que hay en bodega. */
  receta?: IngredienteCaja[];
};

export type Linea = {
  productoId: number;
  cantidad: number;
  nota: string;
  /** Las partes de un helado armado comparten grupo. */
  grupo?: string;
  /** Ingredientes que el cliente no quiere (ids de insumo). */
  sin?: number[];
};

/**
 * Lo que va quedando en bodega con el pedido en pantalla, recorrido en
 * orden como lo hará el cobro (varios productos comparten ingredientes,
 * como los barquillos). Devuelve lo que queda por insumo y, por línea,
 * cuántas unidades van completas y cuántas sin qué.
 */
export function simularPedido(
  productos: readonly ProductoCaja[],
  lineas: readonly Linea[],
) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  const restante = new Map<number, number>();
  const grupos = lineas.map((l) => {
    const receta = porId.get(l.productoId)?.receta;
    if (!receta) return [];
    const sin = l.sin ?? [];
    return repartirUnidades(
      receta.filter((r) => !sin.includes(r.insumoId)),
      l.cantidad,
      restante,
    ).grupos;
  });
  return { restante, grupos };
}

/**
 * Cómo está un producto con lo que queda (después del pedido): cuántas
 * porciones completas, qué le faltaría a la próxima unidad y si ya no se
 * puede vender (no habría ninguno de sus ingredientes).
 */
export function enVivo(
  p: ProductoCaja,
  restante: ReadonlyMap<number, number>,
  sin: readonly number[] = [],
) {
  if (!p.receta)
    return {
      porciones: p.porciones,
      faltan: [],
      agotado: p.estado === "agotado",
    };
  const receta = p.receta.filter((r) => !sin.includes(r.insumoId));
  if (receta.length === 0) return { porciones: 0, faltan: [], agotado: true };
  const hay = (r: IngredienteCaja) => restante.get(r.insumoId) ?? r.stock;
  const porciones = Math.min(
    ...receta.map((r) => Math.floor(hay(r) / r.cantidad)),
  );
  const cortos = receta.filter((r) => hay(r) < r.cantidad);
  // Lo básico primero: es lo que explica por qué está agotado.
  const faltan = [
    ...cortos.filter((r) => r.basico),
    ...cortos.filter((r) => !r.basico),
  ].map((r) => r.nombre);
  return {
    porciones,
    faltan,
    agotado: cortos.length === receta.length || cortos.some((r) => r.basico),
  };
}

const minusculas = (r: { nombre: string }) => r.nombre.toLowerCase();
const enLista = (nombres: string[]) =>
  nombres.length <= 1
    ? (nombres[0] ?? "")
    : `${nombres.slice(0, -1).join(", ")} y ${nombres.at(-1)}`;

/** Cuántas unidades de cada producto lleva el pedido, sumando los helados armados. */
export function unidadesPorProducto(lineas: readonly Linea[]) {
  const n = new Map<number, number>();
  for (const l of lineas)
    n.set(l.productoId, (n.get(l.productoId) ?? 0) + l.cantidad);
  return n;
}

/** Cuántas cosas lleva el pedido: un helado armado cuenta como una. */
export function contarUnidades(lineas: readonly Linea[]) {
  const grupos = new Set(lineas.flatMap((l) => (l.grupo ? [l.grupo] : [])));
  return (
    grupos.size + lineas.reduce((s, l) => s + (l.grupo ? 0 : l.cantidad), 0)
  );
}

/** Estado del pedido que se arma en pantalla (venta rápida o ronda de mesa). */
export function usePedido() {
  const [lineas, setLineas] = useState<Linea[]>([]);
  // Funciones aparte que solo usan setLineas: React Compiler las deja
  // estables y las tarjetas del catálogo no se vuelven a dibujar todas.
  const agregar = (productoId: number) =>
    setLineas((ls) =>
      ls.some((l) => l.productoId === productoId && !l.grupo)
        ? ls.map((l) =>
            l.productoId === productoId && !l.grupo
              ? { ...l, cantidad: l.cantidad + 1 }
              : l,
          )
        : [...ls, { productoId, cantidad: 1, nota: "" }],
    );
  /** Un helado armado: base, bolas y lo de encima, como un solo pedido. */
  const agregarHelado = (partes: readonly number[]) => {
    const grupo = crypto.randomUUID().slice(0, 8);
    const cuenta = new Map<number, number>();
    for (const id of partes) cuenta.set(id, (cuenta.get(id) ?? 0) + 1);
    setLineas((ls) => [
      ...ls,
      ...[...cuenta].map(([productoId, cantidad]) => ({
        productoId,
        cantidad,
        nota: "",
        grupo,
      })),
    ]);
  };
  const cambiar = (productoId: number, cambio: Partial<Linea>) =>
    setLineas((ls) =>
      ls
        .map((l) =>
          l.productoId === productoId && !l.grupo ? { ...l, ...cambio } : l,
        )
        .filter((l) => l.cantidad > 0),
    );
  const quitarGrupo = (grupo: string) =>
    setLineas((ls) => ls.filter((l) => l.grupo !== grupo));
  /** La nota de un helado armado va en su primera parte. */
  const notaDeGrupo = (grupo: string, nota: string) =>
    setLineas((ls) => {
      const primera = ls.findIndex((l) => l.grupo === grupo);
      return ls.map((l, i) => (i === primera ? { ...l, nota } : l));
    });
  const vaciar = () => setLineas([]);
  /** Reemplaza el carrito por un pedido que llegó de la web. */
  const cargar = (
    nuevas: readonly { productoId: number; cantidad: number; sin?: number[] }[],
  ) =>
    setLineas(
      nuevas.map(({ productoId, cantidad, sin }) => ({
        productoId,
        cantidad,
        nota: "",
        ...(sin?.length ? { sin: [...sin] } : {}),
      })),
    );
  return {
    lineas,
    cargar,
    agregar,
    agregarHelado,
    cambiar,
    quitarGrupo,
    notaDeGrupo,
    vaciar,
  };
}

const chip =
  "h-10 shrink-0 rounded-full bg-papel px-4 text-sm font-semibold shadow-[0_0_0_1px_rgb(61_28_12/0.12)] transition-[background-color,box-shadow] hover:shadow-[0_0_0_1px_rgb(61_28_12/0.4)] aria-pressed:bg-chocolate aria-pressed:text-crema aria-pressed:shadow-[inset_0_-2px_0_rgb(0_0_0/0.3)]";

/** Tarjeta del catálogo: la foto va adentro, con su propio borde redondeado. */
const claseTarjeta =
  "tarjeta-viva group relative flex h-full w-full flex-col rounded-[1.25rem] p-1.5 text-left shadow-[0_0_0_1px_rgb(61_28_12/0.08)] active:scale-[0.97]";

/** El «+» de cada tarjeta: una tecla redonda con relieve. */
const claseMas =
  "grid size-9 shrink-0 place-items-center rounded-full text-xl leading-none shadow-[inset_0_-2px_0_rgb(0_0_0/0.22)] transition-transform group-active:scale-90";

/** Productos para tocar y agregar. Lo agotado se ve pero no se puede agregar. */
export function CatalogoCaja({
  productos,
  lineas,
  alAgregar,
  alArmar,
}: {
  productos: ProductoCaja[];
  lineas: Linea[];
  alAgregar: (id: number) => void;
  /** Si se pasa, aparece «Armar helado» (cono + bolas + encima). */
  alArmar?: (partes: number[]) => void;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [armando, setArmando] = useState(false);
  const sePuedeArmar =
    alArmar !== undefined &&
    productos.some((p) => p.categoriaSlug === "conos") &&
    productos.some((p) => p.categoriaSlug === "sabores");
  const [categoria, setCategoria] = useState<number | null>(null);
  const completo = useListaCompleta();
  const texto = useDeferredValue(busqueda);
  // Con «Armar helado», los conos, sabores y toppings sueltos no están en
  // el catálogo, tampoco al buscar: se eligen dentro del armador. Si la
  // búsqueda coincide con alguno, se ofrece abrir el armador.
  const catalogo = sePuedeArmar
    ? productos.filter((p) => !PARTES_DE_HELADO.includes(p.categoriaSlug))
    : productos;
  const categorias = [
    ...new Map(catalogo.map((p) => [p.categoriaId, p.categoria])),
  ];
  const enPedido = unidadesPorProducto(lineas);
  const { restante } = simularPedido(productos, lineas);
  const partesBuscadas =
    sePuedeArmar && texto
      ? productos.filter(
          (p) =>
            PARTES_DE_HELADO.includes(p.categoriaSlug) &&
            coincideBusqueda(`${p.nombre} ${p.categoria}`, texto),
        )
      : [];
  const verArmar =
    sePuedeArmar &&
    (texto
      ? partesBuscadas.length > 0
      : categoria === null ||
        productos.find((p) => p.categoriaId === categoria)?.categoriaSlug ===
          "copas");
  const masBarato = (slug: string) =>
    Math.min(
      ...productos
        .filter((p) => p.categoriaSlug === slug)
        .map((p) => p.precioCentavos),
    );
  const desde = sePuedeArmar ? masBarato("conos") + masBarato("sabores") : 0;
  const visibles = catalogo.filter(
    (p) =>
      (categoria === null || p.categoriaId === categoria) &&
      coincideBusqueda(`${p.nombre} ${p.categoria}`, texto),
  );

  return (
    <div className="space-y-4">
      <input
        type="search"
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
        placeholder="Buscar producto…"
        aria-label="Buscar producto"
        className={claseCampo}
      />
      <div className="-mx-4 flex gap-2 sin-barra overflow-x-auto px-4 pb-1 lg:mx-0 lg:flex-wrap lg:px-0">
        <button
          type="button"
          aria-pressed={categoria === null}
          onClick={() => setCategoria(null)}
          className={chip}
        >
          Todo
        </button>
        {categorias.map(([id, nombre]) => (
          <button
            key={id}
            type="button"
            aria-pressed={categoria === id}
            onClick={() => setCategoria(id)}
            className={chip}
          >
            {nombre}
          </button>
        ))}
      </div>
      {sePuedeArmar && alArmar && (
        <ArmadorHelado
          productos={productos}
          usados={enPedido}
          abierto={armando}
          alCerrar={() => setArmando(false)}
          alAgregar={alArmar}
        />
      )}
      {partesBuscadas.length > 0 && (
        <p className="rounded-2xl bg-fucsia-50 px-4 py-3 text-sm text-fucsia-700">
          <span className="font-semibold">
            {partesBuscadas
              .slice(0, 3)
              .map((p) => p.nombre)
              .join(", ")}
            {partesBuscadas.length > 3 ? "…" : ""}
          </span>{" "}
          {partesBuscadas.length === 1 ? "se elige" : "se eligen"} dentro de
          «Armar helado».
        </p>
      )}
      {/* Las columnas salen del espacio real (no del ancho de pantalla):
          con el menú y el pedido al lado, en una tablet quedan dos
          tarjetas anchas en vez de tres angostas. */}
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(10.5rem,calc(50%-0.4rem)),1fr))] gap-3">
        {verArmar && (
          <li>
            <button
              type="button"
              onClick={() => setArmando(true)}
              className={`${claseTarjeta} bg-fucsia-700 text-white`}
            >
              <span className="relative block aspect-[4/3] overflow-hidden rounded-[0.9rem] bg-fucsia">
                {/* mostrador */}
                <span
                  aria-hidden
                  className="absolute inset-x-0 bottom-0 h-1/5 bg-black/10"
                />
                <span className="absolute inset-x-0 top-1.5 bottom-0 mx-auto w-1/2 origin-bottom transition-transform duration-500 ease-[var(--ease-suave)] group-hover:-rotate-6 group-hover:scale-105">
                  <DibujoHelado
                    base="Cono"
                    bolas={["Bola de mora", "Bola de vainilla"]}
                    encima={["Salsa de chocolate"]}
                    animar={false}
                    decorativo
                  />
                </span>
              </span>
              <span className="flex flex-1 items-end justify-between gap-2 px-1.5 pt-2.5 pb-1">
                <span className="min-w-0">
                  <span className="block leading-snug font-semibold">
                    Armar helado
                  </span>
                  <span className="block text-sm text-white tabular-nums">
                    desde {formatearDolares(desde)}
                  </span>
                </span>
                <span
                  aria-hidden
                  className={`${claseMas} bg-white text-fucsia-fondo`}
                >
                  +
                </span>
              </span>
            </button>
          </li>
        )}
        {(completo ? visibles : visibles.slice(0, PRIMERAS)).map((p) => (
          <TarjetaCaja
            key={p.id}
            producto={p}
            enPedido={enPedido.get(p.id) ?? 0}
            vivo={vivoDe(p, restante)}
            alAgregar={alAgregar}
          />
        ))}
      </ul>
      {visibles.length === 0 && !verArmar && (
        <p className="rounded-2xl border border-dashed border-chocolate/20 px-5 py-10 text-center text-chocolate-600">
          No hay productos con esa búsqueda.
        </p>
      )}
    </div>
  );
}

/**
 * El estado en vivo de un producto como texto («porciones|agotado|faltan…»):
 * un valor simple, para que al agregar algo solo se vuelvan a dibujar las
 * tarjetas que de verdad cambian.
 */
function vivoDe(p: ProductoCaja, restante: ReadonlyMap<number, number>) {
  const v = enVivo(p, restante);
  return [v.porciones, v.agotado ? 1 : 0, ...v.faltan].join("|");
}

/**
 * Botón sobre la tarjeta de un producto agotado o por agotarse: abre una
 * ventana que dice qué se va a pedir (el producto, cómo está y qué
 * ingrediente falta) y, al confirmar, avisa a administración. Va fuera
 * del botón de la tarjeta, que agrega al pedido.
 */
function PedirReposicion({
  productoId,
  nombre,
  agotado,
  porciones,
  faltan,
  acaban,
}: {
  productoId: number;
  nombre: string;
  agotado: boolean;
  porciones: number;
  /** Lo que ya no alcanza ni para una porción. */
  faltan: string[];
  /** Lo que se está acabando, con para cuántas porciones alcanza. */
  acaban: { nombre: string; alcanza: number }[];
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [pidiendo, empezar] = useTransition();
  const [respuesta, setRespuesta] = useState<RespuestaReposicion | null>(null);
  const pedido = respuesta?.ok === true;
  return (
    <>
      <button
        type="button"
        onClick={() => dialogo.current?.showModal()}
        className={`pointer-events-auto inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 text-xs font-bold transition-colors ${pedido ? "bg-verde text-crema" : "bg-chocolate/10 text-chocolate hover:bg-chocolate hover:text-crema"}`}
      >
        {pedido ? "Pedido" : "Pedir más"}
        <span className="sr-only">
          {pedido ? ` (ya se pidió reponer ${nombre})` : ` de ${nombre}`}
        </span>
      </button>
      <dialog
        ref={dialogo}
        aria-label={`Pedir que repongan ${nombre}`}
        className="pointer-events-auto m-auto w-[min(100%-2rem,26rem)] rounded-3xl bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        <div className="space-y-4 p-6">
          {pedido ? (
            <>
              <h2 className="text-2xl">Listo</h2>
              <p className="text-chocolate-600">
                Administración ya sabe que hay que reponer{" "}
                <span className="font-semibold text-chocolate">{nombre}</span>
                {respuesta.veces > 1
                  ? `. Ya lo han pedido ${respuesta.veces} veces.`
                  : "."}
              </p>
            </>
          ) : (
            <>
              <h2 className="text-2xl">Pedir que repongan</h2>
              <div className="rounded-2xl bg-papel p-4">
                <p className="text-lg font-semibold">{nombre}</p>
                <p className="mt-1 text-sm text-chocolate-600">
                  {agotado
                    ? "Está agotado: no se puede vender"
                    : faltan.length > 0
                      ? "Se puede vender, pero incompleto"
                      : porciones === 1
                        ? "Queda 1 porción"
                        : `Quedan ${porciones} porciones`}
                  {faltan.length > 0 || acaban.length > 0 ? " porque:" : "."}
                </p>
                {(faltan.length > 0 || acaban.length > 0) && (
                  <ul className="mt-2 space-y-1 text-sm">
                    {faltan.map((f) => (
                      <li key={f} className="flex justify-between gap-3">
                        <span className="font-semibold text-fucsia-700">
                          {f}
                        </span>
                        <span className="text-chocolate-600">se acabó</span>
                      </li>
                    ))}
                    {acaban
                      .filter((a) => !faltan.includes(a.nombre))
                      .map((a) => (
                        <li
                          key={a.nombre}
                          className="flex justify-between gap-3"
                        >
                          <span className="font-semibold text-fucsia-700">
                            {a.nombre}
                          </span>
                          <span className="text-chocolate-600">
                            alcanza para {a.alcanza}
                          </span>
                        </li>
                      ))}
                  </ul>
                )}
              </div>
              <p className="text-sm text-chocolate-600">
                {faltan.length > 0 || acaban.length > 0
                  ? "Eso es lo que se pide reponer. "
                  : ""}
                A administración le llega un aviso con tu nombre y tu caja para
                que lo reponga lo antes posible.
              </p>
              {respuesta?.ok === false && (
                <p role="alert" className="text-sm font-semibold text-rojo">
                  {respuesta.mensaje}
                </p>
              )}
            </>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => dialogo.current?.close()}
              className="h-11 rounded-full px-5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
            >
              {pedido ? "Cerrar" : "Cancelar"}
            </button>
            {!pedido && (
              <button
                type="button"
                disabled={pidiendo}
                onClick={() =>
                  empezar(async () =>
                    setRespuesta(await pedirReposicionAccion(productoId)),
                  )
                }
                className="h-11 rounded-full bg-chocolate px-5 text-sm font-semibold text-crema transition-opacity disabled:opacity-60"
              >
                {pidiendo ? "Pidiendo…" : "Pedir reposición"}
              </button>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}

/**
 * Una tarjeta del catálogo. Va aparte para que, al tocar un producto,
 * React vuelva a dibujar solo esa tarjeta y no las 60. Las que están
 * fuera de la pantalla no se pintan (content-visibility).
 */
function TarjetaCaja({
  producto: p,
  enPedido: n,
  vivo,
  alAgregar,
}: {
  producto: ProductoCaja;
  enPedido: number;
  /** Cómo queda con lo que ya está en el pedido (ver vivoDe). */
  vivo: string;
  alAgregar: (id: number) => void;
}) {
  const [porcionesTexto, agotadoTexto, ...faltanNombres] = vivo.split("|");
  const porciones = Number(porcionesTexto);
  const agotado = agotadoTexto === "1";
  // Se puede vender, pero con algún ingrediente menos.
  const incompleto = agotado ? null : faltanNombres.map((x) => x.toLowerCase());
  // Por qué no se puede agregar más: el insumo que falta.
  // Por qué no se puede agregar (más): lo que falta, o la receta vacía.
  const motivo = !agotado
    ? null
    : faltanNombres[0]
      ? `${n > 0 ? "No alcanza más" : "Falta"} ${faltanNombres[0].toLowerCase()}`
      : "Sin receta";
  const bajo = porciones <= POCAS_PORCIONES;
  // Todas las tarjetas llevan la franja de estado al pie («Completo» si no
  // falta nada): así miden lo mismo y la fila no queda con huecos.
  const estado = agotado
    ? (motivo ?? "Agotado")
    : incompleto?.length
      ? `Sin ${enLista(incompleto)}`
      : bajo
        ? `Quedan ${porciones}`
        : "Completo";
  return (
    <li className="@container relative [contain-intrinsic-size:auto_15rem] [content-visibility:auto]">
      {/* Al pie de la tarjeta, debajo del precio (nunca sobre la foto): el
          estado a la izquierda y «Pedir más» a la derecha. */}
      <div className="pointer-events-none absolute right-3 bottom-2.5 left-3 z-10 flex h-9 items-center justify-between gap-1.5 border-t border-dashed border-chocolate/15 pt-2">
        <span
          title={estado}
          className={`inline-flex min-w-0 items-center gap-1.5 text-xs font-semibold ${agotado ? "text-fucsia-texto" : "text-chocolate-700"}`}
        >
          <span
            aria-hidden="true"
            className={`size-2 shrink-0 rounded-full ${agotado ? "bg-fucsia-700" : incompleto?.length ? "bg-chocolate-600" : bajo ? "bg-amarillo" : "bg-verde"}`}
          />
          <span className="truncate">{estado}</span>
        </span>
        {(agotado || bajo) && (
          <PedirReposicion
            productoId={p.id}
            nombre={p.nombre}
            agotado={agotado}
            porciones={porciones}
            faltan={faltanNombres}
            acaban={(p.receta ?? [])
              .map((r) => ({
                nombre: r.nombre,
                alcanza: Math.floor(r.stock / r.cantidad),
              }))
              .filter((r) => r.alcanza > 0 && r.alcanza <= POCAS_PORCIONES)
              .sort((a, b) => a.alcanza - b.alcanza)}
          />
        )}
      </div>
      <button
        type="button"
        disabled={agotado}
        onClick={() => alAgregar(p.id)}
        className={`${claseTarjeta} bg-papel disabled:cursor-not-allowed pb-11`}
      >
        <span className="relative block aspect-[4/3] overflow-hidden rounded-[0.9rem] bg-fucsia-50">
          {p.imagenUrl && (
            <Image
              src={p.imagenUrl}
              alt=""
              fill
              sizes="(min-width: 1280px) 14rem, (min-width: 640px) 30vw, 45vw"
              className={`object-cover ${agotado ? "opacity-55 grayscale" : ""}`}
            />
          )}
          {n > 0 && (
            <span
              key={n}
              aria-hidden
              className="absolute top-2 right-2 grid size-8 animate-[aparecer_0.2s_var(--ease-rebote)] place-items-center rounded-full bg-chocolate text-sm font-bold text-crema tabular-nums ring-2 ring-white"
            >
              {n}
            </span>
          )}
          {p.promocion && (
            <span
              aria-hidden
              title={p.promocion.titulo}
              className="absolute top-2 left-2 rounded-full bg-fucsia-700 px-2.5 py-0.5 text-xs font-bold text-white shadow-sm"
            >
              {p.promocion.etiqueta ?? "Promo"}
            </span>
          )}
        </span>
        <span className="flex items-start justify-between gap-2 px-1.5 pt-2.5 pb-1">
          <span className="min-w-0">
            {/* El nombre accesible sale del texto visible (no de aria-label),
                así lo que se lee y lo que se dice por voz coinciden. */}
            <span className="block leading-snug font-semibold">
              <span className="sr-only">Agregar </span>
              {p.nombre}
            </span>
            {p.promocion ? (
              <span className="flex flex-wrap items-baseline gap-x-1.5 text-sm tabular-nums">
                <span className="font-semibold text-fucsia-700">
                  {formatearDolares(p.precioCentavos)}
                </span>
                <s className="text-xs text-chocolate-600">
                  {formatearDolares(p.precioNormalCentavos ?? p.precioCentavos)}
                </s>
              </span>
            ) : (
              <span className="text-sm text-chocolate-600 tabular-nums">
                {formatearDolares(p.precioCentavos)}
              </span>
            )}
            <span className="sr-only">
              {p.promocion ? ` (promoción ${p.promocion.titulo})` : ""}
              {motivo ? ` (${motivo})` : ""}
              {incompleto?.length
                ? ` (se vende sin ${enLista(incompleto)})`
                : ""}
              {n > 0 ? ` (${n} en el pedido)` : ""}
            </span>
          </span>
          <span
            aria-hidden
            className={`${claseMas} bg-fucsia-700 text-white group-disabled:bg-chocolate/20`}
          >
            +
          </span>
        </span>
      </button>
    </li>
  );
}

/** Lo que se va a cobrar o a enviar a la mesa, con cantidades y notas. */
export function ListaPedido({
  productos,
  lineas,
  alCambiar,
  alQuitarGrupo,
  alNotaDeGrupo,
}: {
  productos: ProductoCaja[];
  lineas: Linea[];
  alCambiar: (id: number, cambio: Partial<Linea>) => void;
  alQuitarGrupo: (grupo: string) => void;
  alNotaDeGrupo: (grupo: string, nota: string) => void;
}) {
  const porId = new Map(productos.map((p) => [p.id, p]));
  if (lineas.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-chocolate-600">
        Toca un producto para agregarlo.
      </p>
    );
  }
  const helados = [
    ...new Set(lineas.flatMap((l) => (l.grupo ? [l.grupo] : []))),
  ];
  const simulado = simularPedido(productos, lineas);
  return (
    <ul className="divide-y divide-chocolate/10">
      {helados.map((g, i) => {
        const partes = lineas.filter((l) => l.grupo === g);
        const precio = partes.reduce(
          (s, l) =>
            s + (porId.get(l.productoId)?.precioCentavos ?? 0) * l.cantidad,
          0,
        );
        const nombres = partes.map((l) => {
          const n = porId.get(l.productoId)?.nombre ?? "";
          return l.cantidad > 1 ? `${n} ×${l.cantidad}` : n;
        });
        return (
          <li key={g} className="space-y-2 py-3">
            <div className="flex items-center gap-3">
              <HeladoMini partes={partes} productos={porId} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">
                  Helado armado{helados.length > 1 ? ` ${i + 1}` : ""}
                </span>
                <span className="block text-sm text-chocolate-600">
                  {nombres.join(" · ")}
                </span>
                <span className="text-sm text-chocolate-600 tabular-nums">
                  {formatearDolares(precio)}
                </span>
              </span>
              <button
                type="button"
                onClick={() => alQuitarGrupo(g)}
                aria-label={`Quitar helado armado ${i + 1}`}
                className="grid size-9 place-items-center rounded-full border border-chocolate/15 hover:border-chocolate"
              >
                ×
              </button>
            </div>
            <CampoNota
              valor={partes[0]?.nota ?? ""}
              etiqueta={`Nota para helado armado ${i + 1}`}
              alCambiar={(nota) => alNotaDeGrupo(g, nota)}
            />
          </li>
        );
      })}
      {lineas.map((l, indice) => {
        if (l.grupo) return null;
        const p = porId.get(l.productoId);
        if (!p) return null;
        const sin = l.sin ?? [];
        const grupos = simulado.grupos[indice] ?? [];
        const conFaltas = grupos.filter((g) => g.faltan.length > 0);
        const tope = enVivo(p, simulado.restante, sin).agotado;
        const quitados = (p.receta ?? []).filter((r) =>
          sin.includes(r.insumoId),
        );
        return (
          <li key={l.productoId} className="space-y-2 py-3">
            <div className="flex items-center gap-3">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.nombre}</span>
                {quitados.length > 0 && (
                  <span className="block text-sm font-semibold text-fucsia-700">
                    Sin {enLista(quitados.map(minusculas))}
                  </span>
                )}
                <span className="text-sm text-chocolate-600 tabular-nums">
                  {formatearDolares(p.precioCentavos * l.cantidad)}
                  {p.promocion && (
                    <span className="ml-1.5 font-semibold text-fucsia-700">
                      · {p.promocion.etiqueta ?? p.promocion.titulo}
                    </span>
                  )}
                </span>
              </span>
              <span className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    alCambiar(l.productoId, { cantidad: l.cantidad - 1 })
                  }
                  aria-label={`Uno menos de ${p.nombre}`}
                  className="grid size-9 place-items-center rounded-full border border-chocolate/15 text-lg hover:border-chocolate"
                >
                  −
                </button>
                <span className="w-7 text-center font-semibold tabular-nums">
                  {l.cantidad}
                </span>
                <button
                  type="button"
                  disabled={tope}
                  onClick={() =>
                    alCambiar(l.productoId, { cantidad: l.cantidad + 1 })
                  }
                  aria-label={`Uno más de ${p.nombre}`}
                  className="grid size-9 place-items-center rounded-full border border-chocolate/15 text-lg hover:border-chocolate disabled:opacity-40"
                >
                  +
                </button>
              </span>
            </div>
            {conFaltas.length > 0 && (
              <div className="rounded-xl bg-amarillo/25 px-3 py-2 text-sm leading-snug">
                {grupos.length === 1 ? (
                  <p>
                    <span className="font-semibold">Toma en cuenta:</span> se va
                    a vender con {grupos[0].faltan.length}{" "}
                    {grupos[0].faltan.length === 1
                      ? "ingrediente"
                      : "ingredientes"}{" "}
                    menos (
                    {enLista(grupos[0].faltan.map((x) => x.toLowerCase()))}
                    ), porque no hay en bodega.
                  </p>
                ) : (
                  <>
                    <p>
                      <span className="font-semibold">Toma en cuenta:</span> no
                      hay en bodega para todas. De {l.cantidad}:
                    </p>
                    <ul className="mt-1 list-disc pl-5">
                      {grupos.map((g) => (
                        <li key={g.faltan.join("|") || "completas"}>
                          {textoDeGrupo(g)}
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            )}
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <CampoNota
                valor={l.nota}
                etiqueta={`Nota para ${p.nombre}`}
                alCambiar={(nota) => alCambiar(l.productoId, { nota })}
              />
              {(p.receta?.length ?? 0) > 1 && (
                <QuitarIngredientes
                  receta={p.receta ?? []}
                  sin={sin}
                  nombre={p.nombre}
                  alCambiar={(nuevo) => alCambiar(l.productoId, { sin: nuevo })}
                />
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Ingredientes que el cliente no quiere («sin barquillos»). No se
 * descuentan de bodega y salen en la factura; el precio no cambia.
 * Siempre queda al menos uno.
 */
function QuitarIngredientes({
  receta,
  sin,
  nombre,
  alCambiar,
}: {
  receta: IngredienteCaja[];
  sin: number[];
  nombre: string;
  alCambiar: (sin: number[]) => void;
}) {
  const [abierto, setAbierto] = useState(false);
  if (!abierto) {
    return (
      <button
        type="button"
        onClick={() => setAbierto(true)}
        aria-label={`Quitar ingredientes de ${nombre}`}
        className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
      >
        {sin.length ? "Cambiar ingredientes" : "− Ingredientes"}
      </button>
    );
  }
  const quedan = receta.length - sin.length;
  return (
    <fieldset className="w-full">
      <legend className="mb-1.5 text-xs font-semibold text-chocolate-600">
        Toca lo que el cliente no quiere
      </legend>
      <div className="flex flex-wrap gap-1.5">
        {receta.map((r) => {
          const quitado = sin.includes(r.insumoId);
          return (
            <button
              key={r.insumoId}
              type="button"
              aria-pressed={quitado}
              disabled={!quitado && quedan <= 1}
              onClick={() =>
                alCambiar(
                  quitado
                    ? sin.filter((x) => x !== r.insumoId)
                    : [...sin, r.insumoId],
                )
              }
              className="h-8 rounded-full border border-chocolate/15 bg-papel px-3 text-sm transition-colors hover:border-chocolate disabled:opacity-40 aria-pressed:border-fucsia-700 aria-pressed:bg-fucsia-50 aria-pressed:font-semibold aria-pressed:text-fucsia-700 aria-pressed:line-through"
            >
              {r.nombre}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setAbierto(false)}
          className="h-8 rounded-full bg-chocolate px-3 text-sm font-semibold text-crema"
        >
          Listo
        </button>
      </div>
    </fieldset>
  );
}

/**
 * Nota opcional. Cerrada es solo «+ Nota», para que el pedido no se llene
 * de campos vacíos; se abre al tocarla y queda abierta si tiene texto.
 */
export function CampoNota({
  valor,
  etiqueta,
  alCambiar,
  texto = "+ Nota",
  placeholder = "Sin crema, para llevar…",
}: {
  valor: string;
  etiqueta: string;
  alCambiar: (nota: string) => void;
  texto?: string;
  placeholder?: string;
}) {
  const [abierta, setAbierta] = useState(false);
  if (!abierta && !valor) {
    return (
      <button
        type="button"
        onClick={() => setAbierta(true)}
        aria-label={etiqueta}
        className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
      >
        {texto}
      </button>
    );
  }
  return (
    <input
      // biome-ignore lint/a11y/noAutofocus: se abre al tocar «+ Nota» para escribir de una vez.
      autoFocus={abierta && !valor}
      value={valor}
      onChange={(e) => alCambiar(e.target.value)}
      onBlur={() => setAbierta(false)}
      placeholder={placeholder}
      aria-label={etiqueta}
      maxLength={120}
      className="h-9 w-full rounded-lg border border-chocolate/10 bg-crema-200/50 px-3 text-sm outline-none focus:border-fucsia-700"
    />
  );
}

/** El dibujo del helado, pequeño, para la lista del pedido. */
function HeladoMini({
  partes,
  productos,
}: {
  partes: Linea[];
  productos: Map<number, ProductoCaja>;
}) {
  const lista = partes.flatMap((l) => {
    const p = productos.get(l.productoId);
    return p ? Array.from({ length: l.cantidad }, () => p) : [];
  });
  return (
    <span className="block size-14 shrink-0 rounded-xl bg-fucsia-50">
      <DibujoHelado
        base={lista.find((p) => p.categoriaSlug === "conos")?.nombre ?? null}
        bolas={lista
          .filter((p) => p.categoriaSlug === "sabores")
          .map((p) => p.nombre)}
        encima={lista
          .filter((p) => p.categoriaSlug === "toppings")
          .map((p) => p.nombre)}
        animar={false}
        decorativo
      />
    </span>
  );
}
