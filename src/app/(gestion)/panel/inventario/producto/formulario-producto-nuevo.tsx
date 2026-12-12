"use client";

import { useActionState, useState } from "react";
import { CampoImagen } from "@/components/ui/campo-imagen";
import {
  Aviso,
  BotonGuardar,
  Campo,
  claseCampo,
} from "@/components/ui/formulario";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { aCentavos, formatearDolares } from "@/lib/dinero";
import { claseFicha, Paso, tarjeta } from "../formularios-insumo";
import { EditorReceta, type InsumoOpcion } from "./formulario-producto";

type Accion = (p: EstadoAccion, f: FormData) => Promise<EstadoAccion>;

/** «3,50» → centavos, o null si todavía no se entiende. */
function precioEnCentavos(texto: string) {
  try {
    return texto.trim() ? aCentavos(texto) : null;
  } catch {
    return null;
  }
}

/**
 * Alta de un producto (lo que se vende), en pasos con preguntas sencillas,
 * igual que el de materia prima: qué es, cuánto cuesta, qué lleva y una
 * foto. Abajo, un resumen en vivo de cómo quedará.
 */
export function FormularioProductoNuevo({
  accion,
  categorias,
  insumos,
}: {
  accion: Accion;
  categorias: { id: number; nombre: string }[];
  insumos: InsumoOpcion[];
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const v = estado.valores;
  const [nombre, setNombre] = useState(v?.nombre ?? "");
  const [categoriaId, setCategoriaId] = useState(v?.categoriaId ?? "");
  const [precio, setPrecio] = useState(v?.precio ?? "");
  const centavos = precioEnCentavos(precio);
  const categoria = categorias.find((c) => String(c.id) === categoriaId);

  return (
    <form action={enviar} noValidate className="space-y-5">
      {/* Lo elegido viaja en un campo oculto: al enviar, React reinicia el
          formulario y desmarcaría los botones, aunque se vean elegidos. */}
      <input type="hidden" name="categoriaId" value={categoriaId} />

      <section className={tarjeta}>
        <Paso n={1} titulo="¿Qué es?" />
        <Campo
          etiqueta="Nombre"
          nombre="nombre"
          estado={estado}
          placeholder="Ej.: Copa de mora"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Categoría</legend>
          <div className="flex flex-wrap gap-2">
            {categorias.map((c) => (
              <label key={c.id} className={claseFicha}>
                <input
                  type="radio"
                  name="categoria-eleccion"
                  value={c.id}
                  checked={categoriaId === String(c.id)}
                  onChange={() => setCategoriaId(String(c.id))}
                  className="sr-only"
                />
                {c.nombre}
              </label>
            ))}
          </div>
          {estado.errores?.categoriaId && (
            <p className="mt-2 text-sm text-fucsia-700">
              {estado.errores.categoriaId}
            </p>
          )}
        </fieldset>
      </section>

      <section className={tarjeta}>
        <Paso n={2} titulo="¿Cuánto cuesta?" />
        <Campo
          etiqueta="Precio"
          nombre="precio"
          estado={estado}
          inputMode="decimal"
          sufijo="USD"
          placeholder="3,50"
          value={precio}
          onChange={(e) => setPrecio(e.target.value)}
          ayuda="Sin IVA: se suma solo al cobrar."
          required
        />
      </section>

      <section className={tarjeta}>
        <Paso n={3} titulo="¿Qué lleva?" />
        <EditorReceta
          key={estado.vez ?? 0}
          insumos={insumos}
          inicial={leerReceta(v?.receta)}
          error={estado.errores?.receta}
          precioCentavos={centavos}
        />
      </section>

      <section className={tarjeta}>
        <Paso n={4} titulo="Foto y descripción" ayuda="Opcionales." />
        <CampoImagen
          key={`foto-${estado.vez ?? 0}`}
          actual={null}
          etiqueta="Foto del producto"
          ayuda="Se ve en caja y en el sitio."
        />
        <div className="space-y-1.5">
          <label
            htmlFor="descripcion-nueva"
            className="block text-sm font-semibold"
          >
            Descripción para el sitio
          </label>
          <textarea
            key={estado.vez ?? 0}
            id="descripcion-nueva"
            name="descripcion"
            rows={3}
            defaultValue={v?.descripcion ?? ""}
            placeholder="Ej.: Helado de mora con crema y galleta."
            className={`${claseCampo} h-auto py-3`}
          />
          {estado.errores?.descripcion && (
            <p className="text-sm text-fucsia-700">
              {estado.errores.descripcion}
            </p>
          )}
        </div>
      </section>

      <section
        aria-label="Así quedará"
        aria-live="polite"
        className="space-y-2 rounded-2xl bg-fucsia-50 p-5"
      >
        <p className="text-xs font-semibold tracking-wide text-fucsia-700 uppercase">
          Así quedará
        </p>
        <p className="font-titulo text-2xl">
          {nombre.trim() || "Sin nombre todavía"}
        </p>
        <p className="text-sm">
          {categoria?.nombre ?? "Sin categoría"} ·{" "}
          {centavos !== null ? (
            <strong className="text-fucsia-700 tabular-nums">
              {formatearDolares(centavos)}
            </strong>
          ) : (
            "sin precio"
          )}
        </p>
        <p className="text-sm text-chocolate-600">
          Queda a la venta en caja y en el sitio apenas lo crees.
        </p>
      </section>

      <Aviso estado={estado} />
      <BotonGuardar>Crear producto</BotonGuardar>
    </form>
  );
}

/** La receta escrita antes de un error, para no perderla. */
function leerReceta(texto: string | undefined) {
  if (!texto) return [];
  try {
    const filas = JSON.parse(texto) as {
      insumoId: number | null;
      cantidad: string;
    }[];
    return filas
      .filter((f) => f.insumoId !== null)
      .map((f) => ({
        insumoId: f.insumoId as number,
        cantidad: Number(f.cantidad) || 0,
      }));
  } catch {
    return [];
  }
}
