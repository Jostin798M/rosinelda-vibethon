"use client";

import Image from "next/image";
import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { Flecha } from "@/components/ui/flecha";
import {
  Aviso,
  BotonGuardar,
  Campo,
  CampoFecha,
  Interruptor,
} from "@/components/ui/formulario";
import { Selector } from "@/components/ui/selector";
import type { Promocion } from "@/datos/promociones";
import { ESTADO_INICIAL } from "@/lib/acciones";
import {
  aCentavos,
  formatearDolares,
  formatearPorcentaje,
  porcentajeABp,
  porcentajeDe,
} from "@/lib/dinero";
import {
  describirDias,
  diasDe,
  type EstadoPromocion,
  NOMBRE_DIA,
} from "@/lib/promociones";
import {
  cambiarActivaAccion,
  guardarPromocionAccion,
  quitarPromocionAccion,
} from "./acciones";

type PromocionVista = Promocion & {
  estado: EstadoPromocion;
  inicia: string;
  termina: string;
};

type ProductoVista = {
  id: number;
  nombre: string;
  imagenUrl: string | null;
  categoriaId: number;
  precioCentavos: number;
  porciones: number;
};

type Categoria = { id: number; nombre: string };

const ESTADO: Record<EstadoPromocion, { texto: string; clase: string }> = {
  vigente: { texto: "Vale hoy", clase: "bg-verde/15 text-verde" },
  "otro-dia": {
    texto: "Hoy no toca",
    clase: "bg-crema-300 text-chocolate-600",
  },
  programada: { texto: "Programada", clase: "bg-crema-300 text-chocolate-600" },
  terminada: { texto: "Terminada", clase: "bg-crema-300 text-chocolate-600" },
  pausada: { texto: "Pausada", clase: "bg-crema-300 text-chocolate-600" },
};

const fechaCorta = new Intl.DateTimeFormat("es-EC", {
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});
const mostrarFecha = (texto: string) =>
  fechaCorta.format(new Date(`${texto}T12:00:00Z`));

type Edicion =
  | { modo: "nueva"; productoId?: number }
  | { modo: "editar"; promocion: PromocionVista };

export function Promociones({
  hoy,
  promociones,
  productos,
  categorias,
  sugeridos,
}: {
  hoy: string;
  promociones: PromocionVista[];
  productos: ProductoVista[];
  categorias: Categoria[];
  sugeridos: number[];
}) {
  const [edicion, setEdicion] = useState<Edicion | null>(null);
  const porId = new Map(productos.map((p) => [p.id, p]));
  const grupos: { titulo: string; lista: PromocionVista[] }[] = [
    {
      titulo: "Valen hoy",
      lista: promociones.filter((p) => p.estado === "vigente"),
    },
    {
      titulo: "Otros días y programadas",
      lista: promociones.filter(
        (p) => p.estado === "otro-dia" || p.estado === "programada",
      ),
    },
    {
      titulo: "Pausadas y terminadas",
      lista: promociones.filter(
        (p) => p.estado === "pausada" || p.estado === "terminada",
      ),
    },
  ];

  return (
    <div className="space-y-10">
      {/* Sugerencias según la bodega */}
      {sugeridos.length > 0 && (
        <section aria-labelledby="titulo-sugerencias">
          <h2 id="titulo-sugerencias" className="mb-1 text-xl">
            Lo que más tienes
          </h2>
          <p className="mb-4 text-sm text-chocolate-600">
            Productos sin promoción para los que la bodega alcanza más
            porciones.
          </p>
          <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {sugeridos.map((id) => {
              const p = porId.get(id);
              if (!p) return null;
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() =>
                      setEdicion({ modo: "nueva", productoId: p.id })
                    }
                    aria-label={`Crear promoción para ${p.nombre}, alcanza para ${p.porciones}`}
                    className="tarjeta-viva group flex h-full w-full flex-col rounded-[1.25rem] bg-papel p-1.5 text-left shadow-[0_0_0_1px_rgb(61_28_12/0.08)]"
                  >
                    <span className="relative block aspect-[4/3] overflow-hidden rounded-[0.9rem] bg-fucsia-50">
                      {p.imagenUrl && (
                        <Image
                          src={p.imagenUrl}
                          alt=""
                          fill
                          sizes="(min-width: 768px) 14rem, 45vw"
                          className="object-cover"
                        />
                      )}
                      <span className="absolute bottom-2 left-2 rounded-full bg-papel px-2.5 py-0.5 text-xs font-semibold">
                        Alcanza para {p.porciones}
                      </span>
                    </span>
                    {/* Nombre arriba a lo ancho; precio y «Promocionar» abajo,
                        y si no caben en una línea, «Promocionar» baja. */}
                    <span className="flex min-w-0 flex-1 flex-col px-1.5 pt-2.5 pb-1">
                      <span className="block leading-snug font-semibold break-words">
                        {p.nombre}
                      </span>
                      <span className="mt-auto flex flex-wrap items-baseline justify-between gap-x-2 pt-0.5">
                        <span className="text-sm text-chocolate-600 tabular-nums">
                          {formatearDolares(p.precioCentavos)}
                        </span>
                        <span className="inline-flex items-center gap-1 text-sm font-semibold whitespace-nowrap text-fucsia-700">
                          Promocionar
                          <Flecha className="transition-transform group-hover:translate-x-0.5" />
                        </span>
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl">Tus promociones</h2>
        <button
          type="button"
          onClick={() => setEdicion({ modo: "nueva" })}
          className="boton-principal h-12 px-6"
        >
          + Nueva promoción
        </button>
      </div>

      {promociones.length === 0 && (
        <p className="rounded-3xl bg-papel p-8 text-center text-chocolate-600">
          Todavía no hay promociones.
        </p>
      )}

      {grupos
        .filter((g) => g.lista.length > 0)
        .map((g) => (
          <section key={g.titulo} aria-label={g.titulo} className="space-y-3">
            <h3 className="text-xs font-semibold tracking-wide text-chocolate-600 uppercase">
              {g.titulo}
            </h3>
            <ul className="grid gap-3 md:grid-cols-2">
              {g.lista.map((p) => (
                <TarjetaPromocion
                  key={p.id}
                  promocion={p}
                  alEditar={() => setEdicion({ modo: "editar", promocion: p })}
                />
              ))}
            </ul>
          </section>
        ))}

      {edicion && (
        <DialogoPromocion
          key={
            edicion.modo === "editar"
              ? `e${edicion.promocion.id}`
              : `n${edicion.productoId ?? ""}`
          }
          edicion={edicion}
          hoy={hoy}
          productos={productos}
          categorias={categorias}
          alCerrar={() => setEdicion(null)}
        />
      )}
    </div>
  );
}

/** «$4,50 → $3,75» (con flecha dibujada) o «−15 %». */
function textoValor(p: Promocion): React.ReactNode {
  if (p.tipo === "precio" && p.precioPromoCentavos !== null) {
    return p.productoPrecio ? (
      <>
        {formatearDolares(p.productoPrecio)} <Flecha className="opacity-60" />{" "}
        {formatearDolares(p.precioPromoCentavos)}
      </>
    ) : (
      formatearDolares(p.precioPromoCentavos)
    );
  }
  return p.descuentoBp ? `−${formatearPorcentaje(p.descuentoBp)}` : "";
}

function TarjetaPromocion({
  promocion: p,
  alEditar,
}: {
  promocion: PromocionVista;
  alEditar: () => void;
}) {
  const [confirmar, setConfirmar] = useState(false);
  const [ocupado, iniciar] = useTransition();
  const estado = ESTADO[p.estado];
  const aQue = p.producto ?? (p.categoria ? `Toda ${p.categoria}` : "—");
  return (
    <li
      className={`flex gap-4 rounded-3xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] ${p.estado === "vigente" ? "" : "opacity-80"}`}
    >
      <span className="relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-2xl bg-fucsia-50 font-titulo text-2xl text-fucsia-700">
        {p.productoImagen ? (
          <Image
            src={p.productoImagen}
            alt=""
            fill
            sizes="80px"
            className="object-cover"
          />
        ) : (
          "%"
        )}
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <p className="font-semibold">{p.titulo}</p>
          {p.etiqueta && (
            <span className="rounded-full bg-fucsia-700 px-2 py-0.5 text-xs font-bold text-white">
              {p.etiqueta}
            </span>
          )}
          <span
            className={`rounded-full px-2 py-0.5 text-xs font-semibold ${estado.clase}`}
          >
            {estado.texto}
          </span>
        </div>
        <p className="text-sm">
          {aQue} ·{" "}
          <strong className="text-fucsia-700 tabular-nums">
            {textoValor(p)}
          </strong>
        </p>
        <p className="text-sm text-chocolate-600">
          {describirDias(p.dias)} · desde {mostrarFecha(p.inicia)}
          {p.termina ? ` hasta ${mostrarFecha(p.termina)}` : ", sin fin"}
        </p>
        <div className="flex flex-wrap gap-1 pt-1">
          <button
            type="button"
            onClick={alEditar}
            aria-label={`Editar ${p.titulo}`}
            className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-crema-300/60"
          >
            Editar
          </button>
          <button
            type="button"
            disabled={ocupado}
            onClick={() => iniciar(() => cambiarActivaAccion(p.id, !p.activa))}
            aria-label={`${p.activa ? "Pausar" : "Reanudar"} ${p.titulo}`}
            className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-crema-300/60 disabled:opacity-60"
          >
            {p.activa ? "Pausar" : "Reanudar"}
          </button>
          {confirmar ? (
            <>
              <button
                type="button"
                disabled={ocupado}
                onClick={() => iniciar(() => quitarPromocionAccion(p.id))}
                className="rounded-full bg-fucsia-700 px-3 py-1.5 text-sm font-semibold text-white disabled:opacity-60"
              >
                Sí, quitar
              </button>
              <button
                type="button"
                onClick={() => setConfirmar(false)}
                className="rounded-full px-3 py-1.5 text-sm font-semibold"
              >
                No
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmar(true)}
              aria-label={`Quitar ${p.titulo}`}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700"
            >
              Quitar
            </button>
          )}
        </div>
      </div>
    </li>
  );
}

/** Lunes primero, como se lee la semana aquí. */
const DIAS_SEMANA = [1, 2, 3, 4, 5, 6, 0];

function DialogoPromocion({
  edicion,
  hoy,
  productos,
  categorias,
  alCerrar,
}: {
  edicion: Edicion;
  hoy: string;
  productos: ProductoVista[];
  categorias: Categoria[];
  alCerrar: () => void;
}) {
  const p = edicion.modo === "editar" ? edicion.promocion : null;
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, accion] = useActionState(
    guardarPromocionAccion.bind(null, p?.id ?? null),
    ESTADO_INICIAL,
  );
  const [aplicaA, setAplicaA] = useState<"producto" | "categoria">(
    p?.categoriaId && !p.productoId ? "categoria" : "producto",
  );
  const [productoId, setProductoId] = useState(
    String(
      p?.productoId ??
        (edicion.modo === "nueva" ? (edicion.productoId ?? "") : ""),
    ),
  );
  const [categoriaId, setCategoriaId] = useState(String(p?.categoriaId ?? ""));
  const [tipo, setTipo] = useState<"precio" | "porcentaje">(
    p?.tipo ?? "precio",
  );
  const [valor, setValor] = useState(
    p?.tipo === "precio" && p.precioPromoCentavos
      ? (p.precioPromoCentavos / 100).toFixed(2).replace(".", ",")
      : p?.descuentoBp
        ? String(p.descuentoBp / 100).replace(".", ",")
        : "",
  );
  const [dias, setDias] = useState<number[]>(diasDe(p?.dias ?? null) ?? []);
  const [inicia, setInicia] = useState(p?.inicia ?? hoy);
  const [termina, setTermina] = useState(p?.termina ?? "");

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);
  useEffect(() => {
    if (estado.ok) alCerrar();
  }, [estado, alCerrar]);

  const producto = productos.find((x) => String(x.id) === productoId);
  const tipoEfectivo = aplicaA === "categoria" ? "porcentaje" : tipo;

  // Vista previa del precio que quedará.
  let vista: React.ReactNode = null;
  try {
    if (aplicaA === "producto" && producto && valor) {
      const nuevo =
        tipoEfectivo === "precio"
          ? aCentavos(valor)
          : producto.precioCentavos -
            porcentajeDe(producto.precioCentavos, porcentajeABp(valor));
      vista =
        nuevo >= producto.precioCentavos ? (
          `Debe quedar por debajo de ${formatearDolares(producto.precioCentavos)}.`
        ) : (
          <>
            {producto.nombre}: {formatearDolares(producto.precioCentavos)}{" "}
            <Flecha className="opacity-60" /> {formatearDolares(nuevo)} (ahorra{" "}
            {formatearDolares(producto.precioCentavos - nuevo)})
          </>
        );
    } else if (aplicaA === "categoria" && valor) {
      vista = `Todo ${categorias.find((c) => String(c.id) === categoriaId)?.nombre ?? "lo de la categoría"} con ${formatearPorcentaje(porcentajeABp(valor))} menos.`;
    }
  } catch {
    vista = null;
  }

  const error = (campo: string) =>
    estado.errores?.[campo] && (
      <p className="text-sm text-fucsia-700">{estado.errores[campo]}</p>
    );
  const claseSegmento =
    "cursor-pointer rounded-xl px-2 py-2.5 text-center text-sm font-semibold text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-disabled:cursor-not-allowed has-disabled:opacity-40 has-focus-visible:outline-2";

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby="titulo-promocion"
      className="m-auto max-h-[100dvh] w-full max-w-xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <form action={accion} noValidate className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-promocion" className="text-2xl">
            {p ? "Editar promoción" : "Nueva promoción"}
          </h2>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Se aplica a</legend>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-crema-300/60 p-1">
            {(
              [
                ["producto", "Un producto"],
                ["categoria", "Una categoría"],
              ] as const
            ).map(([v, t]) => (
              <label key={v} className={claseSegmento}>
                <input
                  type="radio"
                  name="aplicaA"
                  value={v}
                  checked={aplicaA === v}
                  onChange={() => setAplicaA(v)}
                  className="sr-only"
                />
                {t}
              </label>
            ))}
          </div>
        </fieldset>

        {aplicaA === "producto" ? (
          <div className="space-y-1.5">
            <label
              htmlFor="promo-producto"
              className="block text-sm font-semibold"
            >
              Producto
            </label>
            <Selector
              id="promo-producto"
              nombre="productoId"
              valor={productoId}
              alCambiar={setProductoId}
              placeholder="Elige un producto…"
              invalido={!!estado.errores?.productoId}
              opciones={productos.map((x) => ({
                valor: String(x.id),
                texto: x.nombre,
                detalle: `${formatearDolares(x.precioCentavos)} · ${x.porciones} porc.`,
              }))}
            />
            {error("productoId")}
          </div>
        ) : (
          <div className="space-y-1.5">
            <label
              htmlFor="promo-categoria"
              className="block text-sm font-semibold"
            >
              Categoría
            </label>
            <Selector
              id="promo-categoria"
              nombre="categoriaId"
              valor={categoriaId}
              alCambiar={setCategoriaId}
              placeholder="Elige una categoría…"
              invalido={!!estado.errores?.categoriaId}
              opciones={categorias.map((c) => ({
                valor: String(c.id),
                texto: c.nombre,
              }))}
            />
            {error("categoriaId")}
          </div>
        )}

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tipo</legend>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-crema-300/60 p-1">
            <label className={claseSegmento}>
              <input
                type="radio"
                name="tipo"
                value="precio"
                checked={tipoEfectivo === "precio"}
                disabled={aplicaA === "categoria"}
                onChange={() => setTipo("precio")}
                className="sr-only"
              />
              Precio especial
            </label>
            <label className={claseSegmento}>
              <input
                type="radio"
                name="tipo"
                value="porcentaje"
                checked={tipoEfectivo === "porcentaje"}
                onChange={() => setTipo("porcentaje")}
                className="sr-only"
              />
              Porcentaje
            </label>
          </div>
          {error("tipo")}
        </fieldset>

        <Campo
          key={tipoEfectivo}
          etiqueta={
            tipoEfectivo === "precio" ? "Precio de promoción" : "Descuento"
          }
          nombre={tipoEfectivo === "precio" ? "precio" : "porcentaje"}
          sufijo={tipoEfectivo === "precio" ? "USD" : "%"}
          inputMode="decimal"
          estado={estado}
          value={valor}
          onChange={(e) => setValor(e.target.value)}
        />
        {vista && (
          <p className="-mt-2 rounded-xl bg-fucsia-50 px-4 py-2.5 text-sm font-semibold text-fucsia-700">
            {vista}
          </p>
        )}

        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Nombre"
            nombre="titulo"
            estado={estado}
            defaultValue={p?.titulo}
            placeholder="Martes de Copa Amor"
          />
          <Campo
            etiqueta="Etiqueta corta (opcional)"
            nombre="etiqueta"
            estado={estado}
            defaultValue={p?.etiqueta ?? ""}
            placeholder="Martes, 2x1, −20 %"
          />
        </div>
        <Campo
          etiqueta="Descripción para el sitio (opcional)"
          nombre="descripcion"
          estado={estado}
          defaultValue={p?.descripcion ?? ""}
        />

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">
            Días{" "}
            <span className="font-normal text-chocolate-600">
              (ninguno = todos los días)
            </span>
          </legend>
          <div className="flex flex-wrap gap-1.5">
            {DIAS_SEMANA.map((d) => (
              <label
                key={d}
                className="grid h-10 min-w-12 cursor-pointer place-items-center rounded-full border border-chocolate/20 px-3 text-sm font-semibold transition-colors hover:border-chocolate has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-crema has-focus-visible:outline-2"
              >
                <input
                  type="checkbox"
                  name="dias"
                  value={d}
                  checked={dias.includes(d)}
                  onChange={(e) =>
                    setDias((ds) =>
                      e.target.checked ? [...ds, d] : ds.filter((x) => x !== d),
                    )
                  }
                  className="sr-only"
                />
                {NOMBRE_DIA[d]}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <CampoFecha
            etiqueta="Desde"
            nombre="inicia"
            estado={estado}
            valor={inicia}
            alCambiar={setInicia}
          />
          <CampoFecha
            etiqueta="Hasta (opcional)"
            nombre="termina"
            estado={estado}
            valor={termina}
            alCambiar={setTermina}
            min={inicia || undefined}
            placeholder="Sin fecha de fin"
          />
        </div>

        <Interruptor
          etiqueta="Activa"
          nombre="activa"
          ayuda="Si la apagas, queda guardada pero no se aplica."
          defaultChecked={
            estado.valores
              ? estado.valores.activa === "on"
              : (p?.activa ?? true)
          }
        />

        <Aviso estado={estado} />
        <BotonGuardar>{p ? "Guardar cambios" : "Crear promoción"}</BotonGuardar>
      </form>
    </dialog>
  );
}
