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
import { TIPOS_INSUMO, type TipoInsumo, type Unidad } from "@/db/esquema";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { NOMBRE_TIPO, sufijoUnidad } from "@/lib/cantidades";

type Accion = (p: EstadoAccion, f: FormData) => Promise<EstadoAccion>;
type InsumoOpcion = {
  id: number;
  nombre: string;
  unidad: Unidad;
  tipo: TipoInsumo;
};
type Fila = { clave: number; insumoId: number | null; cantidad: string };

/** Precio en centavos → «3,50» para editarlo. */
const comoTexto = (centavos: number) =>
  `${Math.floor(centavos / 100)},${String(centavos % 100).padStart(2, "0")}`;

function EditorReceta({
  insumos,
  inicial,
  error,
}: {
  insumos: InsumoOpcion[];
  inicial: { insumoId: number; cantidad: number }[];
  error?: string;
}) {
  const [filas, setFilas] = useState<Fila[]>(() =>
    inicial.map((l, i) => ({
      clave: i,
      insumoId: l.insumoId,
      cantidad: String(l.cantidad),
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
    <fieldset className="space-y-3">
      <legend className="text-sm font-semibold">Receta por porción</legend>
      <p className="text-sm text-chocolate-600">
        Lo que se descuenta de bodega cada vez que se vende una.
      </p>
      <input
        type="hidden"
        name="receta"
        value={JSON.stringify(
          filas.map(({ insumoId, cantidad }) => ({ insumoId, cantidad })),
        )}
      />
      <ul className="space-y-2">
        {filas.map((f, n) => {
          const unidad = f.insumoId ? porId.get(f.insumoId)?.unidad : undefined;
          return (
            <li key={f.clave} className="flex items-center gap-2">
              <select
                aria-label={`Insumo ${n + 1}`}
                value={f.insumoId ?? ""}
                onChange={(e) =>
                  cambiar(f.clave, {
                    insumoId: e.target.value ? Number(e.target.value) : null,
                  })
                }
                className={`${claseCampo} min-w-0 flex-1`}
              >
                <option value="">Elige un insumo…</option>
                {TIPOS_INSUMO.map((t) => {
                  const delTipo = insumos.filter((i) => i.tipo === t);
                  if (delTipo.length === 0) return null;
                  return (
                    <optgroup key={t} label={NOMBRE_TIPO[t]}>
                      {delTipo.map((i) => (
                        <option
                          key={i.id}
                          value={i.id}
                          disabled={usados.has(i.id) && i.id !== f.insumoId}
                        >
                          {i.nombre}
                        </option>
                      ))}
                    </optgroup>
                  );
                })}
              </select>
              <span className="relative w-28 shrink-0">
                <input
                  aria-label={`Cantidad ${n + 1}`}
                  inputMode="numeric"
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
            { clave: siguiente, insumoId: null, cantidad: "" },
          ]);
          setSiguiente((s) => s + 1);
        }}
        className="rounded-full border border-dashed border-chocolate/30 px-4 py-2 text-sm font-semibold hover:border-chocolate"
      >
        + Agregar insumo
      </button>
      {error && <p className="text-sm text-fucsia-700">{error}</p>}
    </fieldset>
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
    receta: { insumoId: number; cantidad: number }[];
  };
  categorias: { id: number; nombre: string }[];
  insumos: InsumoOpcion[];
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  return (
    <form
      action={enviar}
      noValidate
      className="space-y-5 rounded-2xl border border-chocolate/10 bg-white p-5"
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
          ayuda="Sin IVA: se suma al cobrar."
          required
        />
        <div className="space-y-1.5">
          <label htmlFor="categoriaId" className="block text-sm font-semibold">
            Categoría
          </label>
          <select
            key={estado.vez ?? 0}
            id="categoriaId"
            name="categoriaId"
            defaultValue={estado.valores?.categoriaId ?? producto.categoriaId}
            className={claseCampo}
          >
            {categorias.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nombre}
              </option>
            ))}
          </select>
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
