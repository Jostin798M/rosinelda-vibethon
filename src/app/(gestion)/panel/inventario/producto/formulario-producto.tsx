"use client";

import { useActionState, useState } from "react";
import { CampoImagen } from "@/components/ui/campo-imagen";
import {
  Aviso,
  BotonGuardar,
  Campo,
  claseCampo,
  Interruptor,
} from "@/components/ui/formulario";
import { Selector } from "@/components/ui/selector";
import { TIPOS_INSUMO, type TipoInsumo, type Unidad } from "@/db/esquema";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { esBasicoPorDefecto } from "@/lib/basicos";
import { NOMBRE_TIPO, sufijoUnidad } from "@/lib/cantidades";
import { aCentavos, formatearDolares } from "@/lib/dinero";

type Accion = (p: EstadoAccion, f: FormData) => Promise<EstadoAccion>;
export type InsumoOpcion = {
  id: number;
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
  /** Centavos por unidad (g, ml o unidad), según lo pagado. null = sin costo. */
  costo?: number | null;
};
type Fila = {
  clave: number;
  insumoId: number | null;
  cantidad: string;
  basico: boolean;
};

/** Precio en centavos → «3,50» para editarlo. */
const comoTexto = (centavos: number) =>
  `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, "0")}`;

export function EditorReceta({
  insumos,
  inicial,
  error,
  precioCentavos,
}: {
  insumos: InsumoOpcion[];
  inicial: { insumoId: number; cantidad: number; basico?: boolean }[];
  error?: string;
  /** Precio sin IVA, para mostrar cuánto deja. */
  precioCentavos?: number | null;
}) {
  const [filas, setFilas] = useState<Fila[]>(() =>
    inicial.map((l, i) => ({
      clave: i,
      insumoId: l.insumoId,
      cantidad: String(l.cantidad),
      basico: l.basico ?? false,
    })),
  );
  const [siguiente, setSiguiente] = useState(inicial.length);
  const porId = new Map(insumos.map((i) => [i.id, i]));
  const usados = new Set(filas.map((f) => f.insumoId));

  const cambiar = (clave: number, cambio: Partial<Fila>) =>
    setFilas((fs) =>
      fs.map((f) => (f.clave === clave ? { ...f, ...cambio } : f)),
    );

  return (
    <fieldset className="@container space-y-3">
      <legend className="text-sm font-semibold">Receta por porción</legend>
      <p className="text-sm text-chocolate-600">
        Lo que se descuenta de bodega cada vez que se vende una. Marca como{" "}
        <strong>básico</strong> lo que no puede faltar (la bola de helado): sin
        eso no se vende. Lo demás puede faltar y la caja avisa que se vende sin
        eso.
      </p>
      <input
        type="hidden"
        name="receta"
        value={JSON.stringify(
          filas.map(({ insumoId, cantidad, basico }) => ({
            insumoId,
            cantidad,
            basico,
          })),
        )}
      />
      <ul className="space-y-4 @md:space-y-2">
        {filas.map((f, n) => {
          const unidad = f.insumoId ? porId.get(f.insumoId)?.unidad : undefined;
          return (
            <li
              key={f.clave}
              className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-2 @md:grid-cols-[minmax(0,1fr)_7rem_auto_auto]"
            >
              <Selector
                etiqueta={`Insumo ${n + 1}`}
                valor={f.insumoId ? String(f.insumoId) : ""}
                alCambiar={(v) =>
                  cambiar(f.clave, {
                    insumoId: v ? Number(v) : null,
                    // Al elegir el insumo se propone si es básico.
                    basico: (() => {
                      const i = v ? porId.get(Number(v)) : undefined;
                      return i ? esBasicoPorDefecto(i) : false;
                    })(),
                  })
                }
                placeholder="Elige un insumo…"
                className="col-span-3 min-w-0 @md:col-span-1"
                opciones={TIPOS_INSUMO.flatMap((t) =>
                  insumos
                    .filter((i) => i.tipo === t)
                    .map((i) => ({
                      valor: String(i.id),
                      texto: i.nombre,
                      detalle: i.unidad,
                      grupo: NOMBRE_TIPO[t],
                      deshabilitada: usados.has(i.id) && i.id !== f.insumoId,
                    })),
                )}
              />
              <span className="relative">
                <input
                  aria-label={`Cantidad ${n + 1}`}
                  inputMode="numeric"
                  placeholder="Cantidad"
                  value={f.cantidad}
                  onChange={(e) =>
                    cambiar(f.clave, { cantidad: e.target.value })
                  }
                  className={`${claseCampo} pr-10`}
                />
                <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm text-chocolate-600">
                  {unidad ? sufijoUnidad(unidad) : ""}
                </span>
              </span>
              <button
                type="button"
                aria-pressed={f.basico}
                onClick={() => cambiar(f.clave, { basico: !f.basico })}
                aria-label={`Insumo ${n + 1} es básico`}
                title="Sin este ingrediente no se vende"
                className="h-10 rounded-full border border-chocolate/20 px-3 text-sm font-semibold text-chocolate-600 transition-colors hover:border-chocolate aria-pressed:border-chocolate aria-pressed:bg-chocolate aria-pressed:text-crema"
              >
                Básico
              </button>
              <button
                type="button"
                onClick={() =>
                  setFilas((fs) => fs.filter((x) => x.clave !== f.clave))
                }
                aria-label={`Quitar insumo ${n + 1}`}
                className="grid size-10 shrink-0 place-items-center rounded-full text-xl text-chocolate-600 hover:bg-fucsia-50 hover:text-fucsia-700"
              >
                ×
              </button>
            </li>
          );
        })}
      </ul>
      <button
        type="button"
        onClick={() => {
          setFilas((fs) => [
            ...fs,
            { clave: siguiente, insumoId: null, cantidad: "", basico: false },
          ]);
          setSiguiente((s) => s + 1);
        }}
        className="rounded-full border border-dashed border-chocolate/30 px-4 py-2 text-sm font-semibold hover:border-chocolate"
      >
        + Agregar insumo
      </button>
      {error && <p className="text-sm text-fucsia-700">{error}</p>}
      <CostoDeReceta
        filas={filas}
        porId={porId}
        precioCentavos={precioCentavos ?? null}
      />
    </fieldset>
  );
}

/**
 * Lo que cuesta la receta (a lo que se pagó cada insumo) y lo que deja
 * el precio. En heladerías, la receta suele llevarse entre 20 y 30 %.
 */
function CostoDeReceta({
  filas,
  porId,
  precioCentavos,
}: {
  filas: Fila[];
  porId: Map<number, InsumoOpcion>;
  precioCentavos: number | null;
}) {
  const conInsumo = filas.filter((f) => f.insumoId && Number(f.cantidad) > 0);
  if (conInsumo.length === 0) return null;
  let costo = 0;
  const sinCosto: string[] = [];
  for (const f of conInsumo) {
    const i = porId.get(f.insumoId as number);
    if (!i) continue;
    if (i.costo === null || i.costo === undefined) sinCosto.push(i.nombre);
    else costo += i.costo * Number(f.cantidad);
  }
  const centavos = Math.round(costo);
  const parte = precioCentavos ? costo / precioCentavos : null;
  const tono =
    parte === null
      ? "bg-crema-200/70"
      : parte > 0.35
        ? "bg-rojo/10"
        : parte > 0.3
          ? "bg-amarillo/25"
          : "bg-verde/10";
  return (
    <output
      aria-live="polite"
      className={`block rounded-2xl px-4 py-3 text-sm ${tono}`}
    >
      <span className="block">
        La receta cuesta{" "}
        <strong className="tabular-nums">{formatearDolares(centavos)}</strong>{" "}
        por porción
        {sinCosto.length > 0 && " (sin contar lo que no tiene costo)"}.
      </span>
      {precioCentavos !== null && parte !== null && (
        <span className="mt-0.5 block">
          Con el precio de {formatearDolares(precioCentavos)} deja{" "}
          <strong className="tabular-nums">
            {formatearDolares(precioCentavos - centavos)}
          </strong>
          : la receta se lleva el {Math.round(parte * 100)} %
          {parte > 0.35
            ? ". Está cara para su precio (en heladerías se busca 20 a 30 %)."
            : parte > 0.3
              ? ", un poco alto."
              : "."}
        </span>
      )}
      {sinCosto.length > 0 && (
        <span className="mt-0.5 block text-chocolate-600">
          Sin costo registrado: {sinCosto.join(", ")}. Se calcula cuando entren
          con lo que se pagó.
        </span>
      )}
    </output>
  );
}

export function FormularioProducto({
  accion,
  producto,
  categorias,
  insumos,
}: {
  accion: Accion;
  producto: {
    nombre: string;
    precioCentavos: number;
    categoriaId: number;
    descripcion: string | null;
    activo: boolean;
    destacado: boolean;
    imagenUrl: string | null;
    receta: { insumoId: number; cantidad: number; basico: boolean }[];
  };
  categorias: { id: number; nombre: string }[];
  insumos: InsumoOpcion[];
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const [precio, setPrecio] = useState(
    estado.valores?.precio ?? comoTexto(producto.precioCentavos),
  );
  const precioCentavos = (() => {
    try {
      return precio.trim() ? aCentavos(precio) : null;
    } catch {
      return null;
    }
  })();
  return (
    <form
      action={enviar}
      noValidate
      className="space-y-5 rounded-2xl border border-chocolate/10 bg-papel p-5"
    >
      <h2 className="text-xl">Editar producto</h2>
      <Campo
        etiqueta="Nombre"
        nombre="nombre"
        estado={estado}
        defaultValue={producto.nombre}
        required
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Precio"
          nombre="precio"
          estado={estado}
          inputMode="decimal"
          sufijo="USD"
          defaultValue={comoTexto(producto.precioCentavos)}
          onChange={(e) => setPrecio(e.target.value)}
          ayuda="Sin IVA: se suma al cobrar."
          required
        />
        <div className="space-y-1.5">
          <label htmlFor="categoriaId" className="block text-sm font-semibold">
            Categoría
          </label>
          <Selector
            key={estado.vez ?? 0}
            id="categoriaId"
            nombre="categoriaId"
            valorInicial={String(
              estado.valores?.categoriaId ?? producto.categoriaId ?? "",
            )}
            opciones={categorias.map((c) => ({
              valor: String(c.id),
              texto: c.nombre,
            }))}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <label htmlFor="descripcion" className="block text-sm font-semibold">
          Descripción
        </label>
        <textarea
          key={estado.vez ?? 0}
          id="descripcion"
          name="descripcion"
          rows={3}
          defaultValue={
            estado.valores?.descripcion ?? producto.descripcion ?? ""
          }
          className={`${claseCampo} h-auto py-3`}
        />
        {estado.errores?.descripcion && (
          <p className="text-sm text-fucsia-700">
            {estado.errores.descripcion}
          </p>
        )}
      </div>
      <CampoImagen
        key={`foto-${estado.vez ?? 0}`}
        actual={producto.imagenUrl}
      />
      <EditorReceta
        insumos={insumos}
        inicial={producto.receta}
        error={estado.errores?.receta}
        precioCentavos={precioCentavos}
      />
      <div className="divide-y divide-chocolate/10 border-y border-chocolate/10">
        <Interruptor
          etiqueta="A la venta"
          nombre="activo"
          defaultChecked={producto.activo}
          ayuda="Apagado no aparece en caja ni en el sitio."
        />
        <Interruptor
          etiqueta="Destacado"
          nombre="destacado"
          defaultChecked={producto.destacado}
          ayuda="Se muestra primero en el sitio."
        />
      </div>
      <Aviso estado={estado} />
      <BotonGuardar>Guardar producto</BotonGuardar>
    </form>
  );
}
