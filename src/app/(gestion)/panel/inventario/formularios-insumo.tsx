"use client";

import { useActionState, useState } from "react";
import { CampoCantidad } from "@/components/ui/campo-cantidad";
import { CampoImagen } from "@/components/ui/campo-imagen";
import {
  Aviso,
  BotonGuardar,
  Campo,
  Interruptor,
} from "@/components/ui/formulario";
import { Selector } from "@/components/ui/selector";
import { TIPOS_INSUMO, type TipoInsumo, type Unidad } from "@/db/esquema";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import {
  formatearCantidad,
  NOMBRE_TIPO,
  NOMBRE_UNIDAD,
} from "@/lib/cantidades";
import { aCentavos, formatearDolares } from "@/lib/dinero";
import { deDiaDeEcuador, diaDeEcuador } from "@/lib/fechas";
import {
  DIAS_ENTREGA_POR_TIPO,
  VIDA_UTIL_POR_TIPO,
} from "@/lib/sugerencias-insumo";
import { Nivel } from "./nivel";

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
      <Selector
        // React restablece el formulario tras cada envío: la key lo vuelve
        // a crear con lo elegido.
        key={estado.vez ?? 0}
        id="tipo"
        nombre="tipo"
        valorInicial={estado.valores?.tipo ?? valor}
        invalido={!!estado.errores?.tipo}
        opciones={TIPOS_INSUMO.map((t) => ({
          valor: t,
          texto: NOMBRE_TIPO[t],
        }))}
      />
      {estado.errores?.tipo && (
        <p className="text-sm text-fucsia-700">{estado.errores.tipo}</p>
      )}
    </div>
  );
}

export const tarjeta =
  "space-y-4 rounded-2xl border border-chocolate/10 bg-papel p-5";

export function FormularioIngreso({
  accion,
  unidad,
  vidaUtilDias,
}: {
  accion: Accion;
  unidad: Unidad;
  vidaUtilDias: number | null;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const hoy = diaDeEcuador();
  const [entrada, setEntrada] = useState(estado.valores?.entrada ?? hoy);
  // El vencimiento se propone con la vida útil hasta que se escriba otro.
  const [expiraEscrita, setExpiraEscrita] = useState<string | null>(null);
  const propuesta = (() => {
    const f = deDiaDeEcuador(entrada);
    return f && vidaUtilDias
      ? diaDeEcuador(f.getTime() + vidaUtilDias * 86_400_000)
      : "";
  })();
  const expira = expiraEscrita ?? propuesta;
  return (
    <form action={enviar} noValidate className="space-y-4">
      <p className="text-sm text-chocolate-600">
        Cuando llega mercadería. Se suma al stock como un lote nuevo.
      </p>
      <CampoCantidad
        // Tras guardar, el formulario se vacía.
        key={estado.vez ?? 0}
        etiqueta="Cantidad que llegó"
        nombre="cantidad"
        estado={estado}
        unidad={unidad}
        required
      />
      <Campo
        etiqueta="Cuánto pagaste por todo"
        nombre="costo"
        estado={estado}
        inputMode="decimal"
        sufijo="USD"
        ayuda="Opcional, pero con esto el análisis calcula en dólares."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="Llegó el"
          nombre="entrada"
          type="date"
          max={hoy}
          estado={estado}
          value={entrada}
          onChange={(e) => setEntrada(e.target.value)}
        />
        <Campo
          etiqueta="Vence el"
          nombre="expira"
          type="date"
          min={entrada}
          estado={estado}
          value={expira}
          onChange={(e) => setExpiraEscrita(e.target.value)}
          ayuda={
            vidaUtilDias
              ? `Propuesto: dura ${vidaUtilDias} ${vidaUtilDias === 1 ? "día" : "días"}.`
              : "Vacío si no vence."
          }
        />
      </div>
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

const MOTIVOS_MERMA: { valor: string; titulo: string }[] = [
  { valor: "vencido", titulo: "Vencido" },
  { valor: "danado", titulo: "Dañado o derretido" },
  { valor: "preparacion", titulo: "Error al preparar" },
  { valor: "cortesia", titulo: "Cortesía" },
  { valor: "personal", titulo: "Consumo del personal" },
  { valor: "otro", titulo: "Otro" },
];

/** Se botó, se regaló o se consumió algo fuera de una venta. */
export function FormularioMerma({
  accion,
  unidad,
}: {
  accion: Accion;
  unidad: Unidad;
}) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const [motivo, setMotivo] = useState(estado.valores?.motivo ?? "");
  return (
    <form action={enviar} noValidate className="space-y-4">
      <p className="text-sm text-chocolate-600">
        Lo que se botó o se dio sin venderse. Saber por qué ayuda a ver dónde se
        pierde plata.
      </p>
      <input type="hidden" name="motivo" value={motivo} />
      <fieldset>
        <legend className="mb-2 text-sm font-semibold">¿Qué pasó?</legend>
        <div className="flex flex-wrap gap-2">
          {MOTIVOS_MERMA.map((m) => (
            <label key={m.valor} className={claseFicha}>
              <input
                type="radio"
                name="motivo-eleccion"
                value={m.valor}
                checked={motivo === m.valor}
                onChange={() => setMotivo(m.valor)}
                className="sr-only"
              />
              {m.titulo}
            </label>
          ))}
        </div>
        {estado.errores?.motivo && (
          <p className="mt-1.5 text-sm text-fucsia-700">
            {estado.errores.motivo}
          </p>
        )}
      </fieldset>
      <CampoCantidad
        key={estado.vez ?? 0}
        etiqueta="Cantidad"
        nombre="cantidad"
        estado={estado}
        unidad={unidad}
        required
      />
      <Campo
        etiqueta="Nota"
        nombre="nota"
        estado={estado}
        placeholder={motivo === "otro" ? "Cuenta qué pasó" : "Opcional"}
      />
      <Aviso estado={estado} />
      <BotonGuardar enviando="Registrando…">Registrar merma</BotonGuardar>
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
        Escribe lo que hay de verdad. La diferencia con lo que dice el sistema
        es lo que se perdió sin explicación (o sobró). Para una merma conocida,
        usa «Merma».
      </p>
      <CampoCantidad
        key={estado.vez ?? 0}
        etiqueta="Stock contado"
        nombre="stockContado"
        estado={estado}
        unidad={unidad}
        ayuda={`Según el sistema: ${formatearCantidad(actual, unidad)}.`}
        required
      />
      <Campo
        etiqueta="Motivo"
        nombre="nota"
        estado={estado}
        placeholder="Conteo semanal, revisión de bodega…"
        required
      />
      <Aviso estado={estado} />
      <BotonGuardar enviando="Registrando…">Registrar ajuste</BotonGuardar>
    </form>
  );
}

/**
 * Ingreso, merma y conteo físico en una sola tarjeta con pestañas: son
 * las formas de mover el stock a mano y casi nunca se usan a la vez.
 */
export function TarjetaMovimiento({
  ingreso,
  merma,
  ajuste,
  unidad,
  actual,
  vidaUtilDias,
}: {
  ingreso: Accion;
  merma: Accion;
  ajuste: Accion;
  unidad: Unidad;
  actual: number;
  vidaUtilDias: number | null;
}) {
  const [vista, setVista] = useState<"ingreso" | "merma" | "conteo">("ingreso");
  return (
    <section aria-labelledby="titulo-movimiento" className={tarjeta}>
      <h2 id="titulo-movimiento" className="text-xl">
        Mover stock
      </h2>
      <div
        role="tablist"
        aria-label="Tipo de movimiento"
        className="grid grid-cols-3 gap-1 rounded-2xl bg-crema-300/60 p-1"
      >
        {(
          [
            ["ingreso", "Ingreso"],
            ["merma", "Merma"],
            ["conteo", "Conteo"],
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
          <FormularioIngreso
            accion={ingreso}
            unidad={unidad}
            vidaUtilDias={vidaUtilDias}
          />
        ) : vista === "merma" ? (
          <FormularioMerma accion={merma} unidad={unidad} />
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
    diasEntrega: number | null;
    vidaUtilDias: number | null;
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
      <CampoCantidad
        key={`minimo-${estado.vez ?? 0}`}
        etiqueta="Stock mínimo"
        nombre="stockMinimo"
        estado={estado}
        unidad={unidad}
        valorInicial={String(valores.stockMinimo)}
        ayuda="Por debajo de esto aparece la alerta."
        required
      />
      <CampoCantidad
        key={`capacidad-${estado.vez ?? 0}`}
        etiqueta="Capacidad de bodega"
        nombre="capacidad"
        estado={estado}
        unidad={unidad}
        valorInicial={valores.capacidad ? String(valores.capacidad) : ""}
        ayuda="Lo que cabe con la bodega llena. Opcional."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          etiqueta="El proveedor tarda"
          nombre="diasEntrega"
          estado={estado}
          inputMode="numeric"
          sufijo="días"
          defaultValue={valores.diasEntrega ? String(valores.diasEntrega) : ""}
          ayuda="Para avisar a tiempo cuándo pedir."
        />
        <Campo
          etiqueta="Dura desde que llega"
          nombre="vidaUtilDias"
          estado={estado}
          inputMode="numeric"
          sufijo="días"
          defaultValue={
            valores.vidaUtilDias ? String(valores.vidaUtilDias) : ""
          }
          ayuda="Propone el vencimiento. Vacío si no vence."
        />
      </div>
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

/** Segmento elegido de un grupo de opciones (mismo estilo que Promociones). */
export const claseSegmento =
  "flex cursor-pointer flex-col rounded-xl px-3 py-3 text-left text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-focus-visible:outline-2";

export const claseFicha =
  "grid h-11 cursor-pointer place-items-center rounded-full border border-chocolate/20 px-4 text-sm font-semibold transition-colors hover:border-chocolate has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-crema has-focus-visible:outline-2";

const UNIDADES_NUEVO: { valor: Unidad; titulo: string; ejemplo: string }[] = [
  {
    valor: "g",
    titulo: "Por peso",
    ejemplo: "En gramos: helado, fruta, azúcar",
  },
  {
    valor: "ml",
    titulo: "Por volumen",
    ejemplo: "En mililitros: leche, jarabes",
  },
  {
    valor: "unidad",
    titulo: "Por unidades",
    ejemplo: "Contadas: conos, vasos, galletas",
  },
];

/** Número entero escrito en el campo, o null si no se entiende. */
function entero(texto: string) {
  const limpio = texto.replace(/[.\s]/g, "");
  return /^\d+$/.test(limpio) ? Number(limpio) : null;
}

/** Título de cada paso, con su número en un círculo. */
export function Paso({
  n,
  titulo,
  ayuda,
}: {
  n: number;
  titulo: string;
  ayuda?: string;
}) {
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden="true"
        className="grid size-8 shrink-0 place-items-center rounded-full bg-chocolate font-titulo text-lg text-crema"
      >
        {n}
      </span>
      <div>
        <h2 className="text-xl leading-8">{titulo}</h2>
        {ayuda && <p className="text-sm text-chocolate-600">{ayuda}</p>}
      </div>
    </div>
  );
}

/**
 * Alta de un insumo, pensada para cualquier persona: tres pasos con
 * preguntas sencillas, opciones a la vista (botones, no listas) y un
 * resumen que muestra en vivo cómo quedará.
 */
export function FormularioNuevo({ accion }: { accion: Accion }) {
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const v = estado.valores;
  const [nombre, setNombre] = useState(v?.nombre ?? "");
  const [unidad, setUnidad] = useState<Unidad>(
    (v?.unidad as Unidad | undefined) ?? "g",
  );
  const [tipo, setTipo] = useState<TipoInsumo>(
    (v?.tipo as TipoInsumo | undefined) ?? "otro",
  );
  const [stock, setStock] = useState(v?.stockInicial ?? "");
  const [minimo, setMinimo] = useState(v?.stockMinimo ?? "");
  const [capacidad, setCapacidad] = useState(v?.capacidad ?? "");
  const [costo, setCosto] = useState(v?.costo ?? "");
  const hoy = diaDeEcuador();
  const [entrada, setEntrada] = useState(v?.entrada || hoy);
  const [expiraEscrita, setExpiraEscrita] = useState<string | null>(
    v?.expira || null,
  );
  const [vida, setVida] = useState(v?.vidaUtilDias ?? "");
  const [entrega, setEntrega] = useState(v?.diasEntrega ?? "");

  const nStock = entero(stock || "0");
  const nMinimo = entero(minimo || "0");
  const nCapacidad = capacidad ? entero(capacidad) : null;
  const cantidad = (n: number) => formatearCantidad(n, unidad);
  const nVida = vida ? entero(vida) : null;
  const nEntrega = entrega ? entero(entrega) : null;
  const vidaSugerida = VIDA_UTIL_POR_TIPO[tipo];
  // El vencimiento se propone con la vida útil hasta que se escriba otro.
  const propuesta = (() => {
    const f = deDiaDeEcuador(entrada);
    return f && nVida ? diaDeEcuador(f.getTime() + nVida * 86_400_000) : "";
  })();
  const expira = expiraEscrita ?? propuesta;
  const costoCentavos = (() => {
    try {
      return costo.trim() ? aCentavos(costo) : null;
    } catch {
      return null;
    }
  })();
  const fechaBonita = (d: string) =>
    deDiaDeEcuador(d)?.toLocaleDateString("es-EC", {
      day: "numeric",
      month: "long",
      timeZone: "America/Guayaquil",
    });
  // Precio por kilo, litro o unidad, para comparar con el proveedor.
  const porUnidad =
    costoCentavos !== null && nStock
      ? unidad === "unidad"
        ? `${formatearDolares(Math.round(costoCentavos / nStock))} cada una`
        : `${formatearDolares(Math.round((costoCentavos / nStock) * 1000))} por ${unidad === "g" ? "kilo" : "litro"}`
      : null;
  const error = (campo: string) =>
    estado.errores?.[campo] && (
      <p className="text-sm text-fucsia-700">{estado.errores[campo]}</p>
    );

  // Avisos en vivo, antes de guardar.
  const capacidadCorta =
    nCapacidad !== null && nMinimo !== null && nCapacidad < nMinimo;
  const yaBajo =
    nStock !== null && nMinimo !== null && nMinimo > 0 && nStock <= nMinimo;

  return (
    <form action={enviar} noValidate className="space-y-5">
      {/* Lo elegido viaja en campos ocultos: al enviar, React reinicia el
          formulario y desmarcaría los botones, aunque se vean elegidos. */}
      <input type="hidden" name="tipo" value={tipo} />
      <input type="hidden" name="unidad" value={unidad} />
      <section className={tarjeta}>
        <Paso n={1} titulo="¿Qué es?" />
        <Campo
          etiqueta="Nombre"
          nombre="nombre"
          estado={estado}
          placeholder="Ej.: Helado de mora"
          value={nombre}
          onChange={(e) => setNombre(e.target.value)}
          required
        />
        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tipo</legend>
          <div className="flex flex-wrap gap-2">
            {TIPOS_INSUMO.map((t) => (
              <label key={t} className={claseFicha}>
                <input
                  type="radio"
                  name="tipo-eleccion"
                  value={t}
                  checked={tipo === t}
                  onChange={() => setTipo(t)}
                  className="sr-only"
                />
                {NOMBRE_TIPO[t]}
              </label>
            ))}
          </div>
          {error("tipo")}
        </fieldset>
      </section>

      <section className={tarjeta}>
        <Paso
          n={2}
          titulo="¿Cómo se cuenta?"
          ayuda="Las recetas usarán esta medida. Después no se puede cambiar."
        />
        <fieldset>
          <legend className="sr-only">Unidad</legend>
          <div className="grid gap-1 rounded-2xl bg-crema-300/60 p-1 sm:grid-cols-3">
            {UNIDADES_NUEVO.map((u) => (
              <label key={u.valor} className={claseSegmento}>
                <input
                  type="radio"
                  name="unidad-eleccion"
                  value={u.valor}
                  checked={unidad === u.valor}
                  onChange={() => setUnidad(u.valor)}
                  className="sr-only"
                />
                <span className="font-semibold">{u.titulo}</span>
                <span className="text-sm">{u.ejemplo}</span>
              </label>
            ))}
          </div>
          {error("unidad")}
        </fieldset>
      </section>

      <section className={tarjeta}>
        <Paso
          n={3}
          titulo="¿Cuánto hay?"
          ayuda={
            unidad === "unidad"
              ? "Todo en unidades."
              : `Puedes escribir en ${unidad === "g" ? "gramos o kilos" : "mililitros o litros"}: elige arriba de cada campo.`
          }
        />
        <CampoCantidad
          etiqueta="Cantidad que tienes ahora"
          nombre="stockInicial"
          estado={estado}
          unidad={unidad}
          placeholder="0"
          valorInicial={stock}
          alCambiar={setStock}
          ayuda="Si todavía no llega, déjalo en 0."
        />
        {nStock !== null && nStock > 0 && (
          <>
            <Campo
              etiqueta="Cuánto pagaste por eso (opcional)"
              nombre="costo"
              estado={estado}
              inputMode="decimal"
              sufijo="USD"
              value={costo}
              onChange={(e) => setCosto(e.target.value)}
              ayuda={
                porUnidad
                  ? `Sale a ${porUnidad}.`
                  : "Con esto el análisis calcula las pérdidas en dólares."
              }
            />
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo
                etiqueta="Llegó el"
                nombre="entrada"
                type="date"
                max={hoy}
                estado={estado}
                value={entrada}
                onChange={(e) => setEntrada(e.target.value)}
              />
              <Campo
                etiqueta="Vence el"
                nombre="expira"
                type="date"
                min={entrada}
                estado={estado}
                value={expira}
                onChange={(e) => setExpiraEscrita(e.target.value)}
                ayuda={
                  nVida
                    ? `Propuesto: dura ${nVida} ${nVida === 1 ? "día" : "días"}.`
                    : "Vacío si no vence."
                }
              />
            </div>
          </>
        )}
        <CampoCantidad
          etiqueta="Avisarme cuando quede menos de"
          nombre="stockMinimo"
          estado={estado}
          unidad={unidad}
          placeholder="0"
          valorInicial={minimo}
          alCambiar={setMinimo}
          ayuda="Con 0 no avisa nunca."
        />
        <CampoCantidad
          etiqueta="Lo que cabe en la bodega (opcional)"
          nombre="capacidad"
          estado={estado}
          unidad={unidad}
          valorInicial={capacidad}
          alCambiar={setCapacidad}
          ayuda="Sirve para ver qué tan llena está."
        />
        {capacidadCorta && (
          <p className="rounded-xl bg-fucsia-50 px-4 py-2.5 text-sm font-semibold text-fucsia-700">
            Lo que cabe en la bodega no puede ser menos que el aviso.
          </p>
        )}
      </section>

      <section className={tarjeta}>
        <Paso
          n={4}
          titulo="¿Cuánto dura y cuánto tarda?"
          ayuda="Opcional. Sirve para avisar qué se va a vencer y cuándo pedir."
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Dura desde que llega"
            nombre="vidaUtilDias"
            estado={estado}
            inputMode="numeric"
            sufijo="días"
            placeholder={vidaSugerida ? String(vidaSugerida) : ""}
            value={vida}
            onChange={(e) => setVida(e.target.value)}
            ayuda={
              vidaSugerida
                ? `${NOMBRE_TIPO[tipo]}: suele ser ${vidaSugerida} días.`
                : "Vacío si no vence."
            }
          />
          <Campo
            etiqueta="El proveedor tarda"
            nombre="diasEntrega"
            estado={estado}
            inputMode="numeric"
            sufijo="días"
            placeholder={String(DIAS_ENTREGA_POR_TIPO[tipo])}
            value={entrega}
            onChange={(e) => setEntrega(e.target.value)}
            ayuda="Desde que pides hasta que llega."
          />
        </div>
        {vidaSugerida && !vida && (
          <button
            type="button"
            onClick={() => {
              setVida(String(vidaSugerida));
              if (!entrega) setEntrega(String(DIAS_ENTREGA_POR_TIPO[tipo]));
            }}
            className="text-sm font-semibold text-fucsia-700 underline-offset-4 hover:underline"
          >
            Usar lo de siempre para {NOMBRE_TIPO[tipo].toLowerCase()}
          </button>
        )}
      </section>

      <section className={tarjeta}>
        <Paso
          n={5}
          titulo="Foto"
          ayuda="Opcional. Ayuda a reconocerlo rápido."
        />
        <CampoImagen
          key={estado.vez ?? 0}
          actual={null}
          etiqueta="Foto del insumo"
          ayuda="Tal como llega del proveedor."
        />
      </section>

      {/* Resumen en vivo: lo que se va a guardar. */}
      <section
        aria-label="Así quedará"
        aria-live="polite"
        className="space-y-3 rounded-2xl bg-fucsia-50 p-5"
      >
        <p className="text-xs font-semibold tracking-wide text-fucsia-700 uppercase">
          Así quedará
        </p>
        <p className="font-titulo text-2xl text-chocolate">
          {nombre.trim() || "Sin nombre todavía"}
        </p>
        <p className="text-sm text-chocolate">
          {NOMBRE_TIPO[tipo]} · se cuenta{" "}
          {UNIDADES_NUEVO.find((u) => u.valor === unidad)?.titulo.toLowerCase()}
        </p>
        {nStock !== null && nMinimo !== null && (
          <>
            <Nivel
              actual={nStock}
              minimo={nMinimo}
              capacidad={nCapacidad}
              grueso
            />
            <p className="text-sm text-chocolate">
              Hay <strong>{cantidad(nStock)}</strong>
              {nCapacidad ? ` de ${cantidad(nCapacidad)}` : ""}.{" "}
              {nMinimo > 0
                ? `Te avisa cuando baje de ${cantidad(nMinimo)}.`
                : "No avisará cuando se acabe."}
            </p>
            {(costoCentavos !== null || (nStock > 0 && expira)) && (
              <p className="text-sm text-chocolate">
                {costoCentavos !== null &&
                  `Costó ${formatearDolares(costoCentavos)}${porUnidad ? ` (${porUnidad})` : ""}. `}
                {nStock > 0 && expira && `Vence el ${fechaBonita(expira)}.`}
              </p>
            )}
            {nEntrega && (
              <p className="text-sm text-chocolate">
                El proveedor tarda {nEntrega} {nEntrega === 1 ? "día" : "días"}.
              </p>
            )}
            {yaBajo && (
              <p className="text-sm font-semibold text-fucsia-700">
                Ya está en el mínimo: aparecerá como «por reponer».
              </p>
            )}
          </>
        )}
      </section>

      <Aviso estado={estado} />
      <BotonGuardar>Crear insumo</BotonGuardar>
    </form>
  );
}
