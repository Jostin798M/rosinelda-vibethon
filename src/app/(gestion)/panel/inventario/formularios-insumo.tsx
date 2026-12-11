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
import {
  formatearCantidad,
  NOMBRE_TIPO,
  NOMBRE_UNIDAD,
  sufijoUnidad,
} from "@/lib/cantidades";

type Accion = (
  previo: EstadoAccion,
  formData: FormData,
) => Promise<EstadoAccion>;

function SelectorTipo({
  estado,
  valor,
}: {
  estado: EstadoAccion;
  valor: TipoInsumo;
}) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="tipo" className="block text-sm font-semibold">
        Tipo
      </label>
      <select
        // React restablece el formulario tras cada envío y un <select> no
        // toma el nuevo defaultValue: la key lo vuelve a crear con lo elegido.
        key={estado.vez ?? 0}
        id="tipo"
        name="tipo"
        defaultValue={estado.valores?.tipo ?? valor}
        className={claseCampo}
      >
        {TIPOS_INSUMO.map((t) => (
          <option key={t} value={t}>
            {NOMBRE_TIPO[t]}
          </option>
        ))}
      </select>
      {estado.errores?.tipo && (
        <p className="text-sm text-fucsia-700">{estado.errores.tipo}</p>
      )}
    </div>
  );
}

const tarjeta = "space-y-4 rounded-2xl border border-chocolate/10 bg-papel p-5";

export function FormularioIngreso({
  accion,
  unidad,
}: {
  accion: Accion;
  unidad: Unidad;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  return (
    <form action={enviar} noValidate className="space-y-4">
      <p className="text-sm text-chocolate-600">
        Cuando llega mercadería. Se suma al stock.
      </p>
      <Campo
        etiqueta="Cantidad que llegó"
        nombre="cantidad"
        estado={estado}
        inputMode="numeric"
        sufijo={sufijoUnidad(unidad)}
        required
      />
      <Campo
        etiqueta="Nota"
        nombre="nota"
        estado={estado}
        placeholder="Proveedor, factura…"
      />
      <Aviso estado={estado} />
      <BotonGuardar enviando="Registrando…">Registrar ingreso</BotonGuardar>
    </form>
  );
}

export function FormularioAjuste({
  accion,
  unidad,
  actual,
}: {
  accion: Accion;
  unidad: Unidad;
  actual: number;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  return (
    <form action={enviar} noValidate className="space-y-4">
      <p className="text-sm text-chocolate-600">
        Escribe lo que hay de verdad. Se registra la diferencia con lo que dice
        el sistema.
      </p>
      <Campo
        etiqueta="Stock contado"
        nombre="stockContado"
        estado={estado}
        inputMode="numeric"
        sufijo={sufijoUnidad(unidad)}
        ayuda={`Según el sistema: ${formatearCantidad(actual, unidad)}.`}
        required
      />
      <Campo
        etiqueta="Motivo"
        nombre="nota"
        estado={estado}
        placeholder="Merma, producto dañado, conteo…"
        required
      />
      <Aviso estado={estado} />
      <BotonGuardar enviando="Registrando…">Registrar ajuste</BotonGuardar>
    </form>
  );
}

/**
 * Ingreso y conteo físico en una sola tarjeta con pestañas: son las dos
 * formas de mover el stock a mano y casi nunca se usan a la vez.
 */
export function TarjetaMovimiento({
  ingreso,
  ajuste,
  unidad,
  actual,
}: {
  ingreso: Accion;
  ajuste: Accion;
  unidad: Unidad;
  actual: number;
}) {
  const [vista, setVista] = useState<"ingreso" | "conteo">("ingreso");
  return (
    <section aria-labelledby="titulo-movimiento" className={tarjeta}>
      <h2 id="titulo-movimiento" className="text-xl">
        Mover stock
      </h2>
      <div
        role="tablist"
        aria-label="Tipo de movimiento"
        className="grid grid-cols-2 gap-1 rounded-2xl bg-crema-300/60 p-1"
      >
        {(
          [
            ["ingreso", "Ingreso"],
            ["conteo", "Conteo físico"],
          ] as const
        ).map(([valor, titulo]) => (
          <button
            key={valor}
            type="button"
            role="tab"
            aria-selected={vista === valor}
            onClick={() => setVista(valor)}
            className="rounded-xl px-3 py-2.5 text-sm font-semibold text-chocolate-600 transition-colors aria-selected:bg-papel aria-selected:text-chocolate aria-selected:shadow-sm"
          >
            {titulo}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        key={vista}
        className="animate-[aparecer_0.2s_var(--ease-suave)]"
      >
        {vista === "ingreso" ? (
          <FormularioIngreso accion={ingreso} unidad={unidad} />
        ) : (
          <FormularioAjuste accion={ajuste} unidad={unidad} actual={actual} />
        )}
      </div>
    </section>
  );
}

export function FormularioEdicion({
  accion,
  valores,
  unidad,
}: {
  accion: Accion;
  valores: {
    nombre: string;
    tipo: TipoInsumo;
    stockMinimo: number;
    capacidad: number | null;
    activo: boolean;
    imagenUrl: string | null;
  };
  unidad: Unidad;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  return (
    <form action={enviar} noValidate className={tarjeta}>
      <h2 className="text-xl">Datos del insumo</h2>
      <Campo
        etiqueta="Nombre"
        nombre="nombre"
        estado={estado}
        defaultValue={valores.nombre}
        required
      />
      <Campo
        etiqueta="Stock mínimo"
        nombre="stockMinimo"
        estado={estado}
        inputMode="numeric"
        sufijo={sufijoUnidad(unidad)}
        defaultValue={String(valores.stockMinimo)}
        ayuda="Por debajo de esto aparece la alerta."
        required
      />
      <Campo
        etiqueta="Capacidad de bodega"
        nombre="capacidad"
        estado={estado}
        inputMode="numeric"
        sufijo={sufijoUnidad(unidad)}
        defaultValue={valores.capacidad ? String(valores.capacidad) : ""}
        ayuda="Lo que cabe con la bodega llena. Opcional."
      />
      <SelectorTipo estado={estado} valor={valores.tipo} />
      <CampoImagen key={estado.vez ?? 0} actual={valores.imagenUrl} />
      <p className="text-sm text-chocolate-600">
        Unidad: {NOMBRE_UNIDAD[unidad]}. No se cambia porque las recetas y el
        historial están en esa unidad.
      </p>
      <Interruptor
        etiqueta="Activo"
        nombre="activo"
        defaultChecked={valores.activo}
        ayuda="Un insumo inactivo no muestra alertas."
      />
      <Aviso estado={estado} />
      <BotonGuardar />
    </form>
  );
}

export function FormularioNuevo({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  return (
    <form action={enviar} noValidate className={`${tarjeta} max-w-xl`}>
      <Campo
        etiqueta="Nombre"
        nombre="nombre"
        estado={estado}
        placeholder="Ej.: Helado de mora"
        required
      />
      <div className="space-y-1.5">
        <label htmlFor="unidad" className="block text-sm font-semibold">
          Unidad
        </label>
        <select
          key={estado.vez ?? 0}
          id="unidad"
          name="unidad"
          defaultValue={estado.valores?.unidad ?? "g"}
          className={claseCampo}
        >
          <option value="g">Gramos (g)</option>
          <option value="ml">Mililitros (ml)</option>
          <option value="unidad">Unidades</option>
        </select>
        <p className="text-sm text-chocolate-600">
          Las recetas usarán esta unidad. Después no se puede cambiar.
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Stock inicial"
          nombre="stockInicial"
          estado={estado}
          inputMode="numeric"
          defaultValue="0"
          required
        />
        <Campo
          etiqueta="Stock mínimo"
          nombre="stockMinimo"
          estado={estado}
          inputMode="numeric"
          defaultValue="0"
          required
        />
      </div>
      <Campo
        etiqueta="Capacidad de bodega"
        nombre="capacidad"
        estado={estado}
        inputMode="numeric"
        ayuda="Lo que cabe con la bodega llena, en la misma unidad. Opcional."
      />
      <SelectorTipo estado={estado} valor="otro" />
      <CampoImagen
        key={estado.vez ?? 0}
        actual={null}
        ayuda="Opcional. Una foto del producto tal como llega del proveedor."
      />
      <Aviso estado={estado} />
      <BotonGuardar>Crear insumo</BotonGuardar>
    </form>
  );
}
