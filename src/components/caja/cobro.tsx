"use client";

import {
  startTransition,
  useActionState,
  useEffect,
  useRef,
  useState,
} from "react";
import { Aviso, Campo, claseCampo } from "@/components/ui/formulario";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import { TARJETAS_DE_PRUEBA } from "@/lib/pago-simulado";

type Accion = (p: EstadoAccion, f: FormData) => Promise<EstadoAccion>;
type Metodo = "efectivo" | "tarjeta" | "transferencia";

const METODOS: { valor: Metodo; titulo: string }[] = [
  { valor: "efectivo", titulo: "Efectivo" },
  { valor: "tarjeta", titulo: "Tarjeta" },
  { valor: "transferencia", titulo: "Transferencia" },
];

/** Billetes para cobrar rápido: el exacto y los que alcanzan el total. */
function montosRapidos(total: number) {
  const billetes = [100, 500, 1000, 2000, 5000];
  return [total, ...billetes.filter((b) => b > total).slice(0, 3)];
}

const comoTexto = (c: number) =>
  `${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;

/**
 * Diálogo de cobro. Lo usan la venta rápida y las mesas. El total que se
 * muestra es una vista previa: el servidor lo vuelve a calcular.
 */
export function Cobro({
  accion,
  totalCentavos,
  pedidoRef,
  campos,
  abierto,
  alCerrar,
}: {
  accion: Accion;
  totalCentavos: number;
  pedidoRef: string;
  /** Campos ocultos extra (las líneas del pedido en la venta rápida). */
  campos?: Record<string, string>;
  abierto: boolean;
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, enviar, cobrandoAhora] = useActionState(
    accion,
    ESTADO_INICIAL,
  );
  const [metodo, setMetodo] = useState<Metodo>("efectivo");
  const [recibido, setRecibido] = useState("");
  const [conDatos, setConDatos] = useState(false);

  useEffect(() => {
    const d = dialogo.current;
    if (!d) return;
    if (abierto && !d.open) d.showModal();
    if (!abierto && d.open) d.close();
  }, [abierto]);

  let vuelto: number | null = null;
  const m = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(recibido.trim());
  if (m)
    vuelto =
      Number(m[1]) * 100 + Number((m[2] ?? "").padEnd(2, "0")) - totalCentavos;

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby="titulo-cobro"
      className="m-auto max-h-[100dvh] w-full max-w-lg overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-chocolate/50 backdrop:backdrop-blur-sm open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      {/*
        Se envía a mano (no con action={…}) para que React NO reinicie el
        formulario si el cobro falla: así no se pierden lo escrito ni la
        casilla «Factura con datos» al corregir y reintentar.
      */}
      <form
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          const datos = new FormData(e.currentTarget);
          startTransition(() => enviar(datos));
        }}
        className="space-y-5 p-5 sm:p-7"
      >
        <input type="hidden" name="pedidoRef" value={pedidoRef} />
        <input type="hidden" name="metodo" value={metodo} />
        {Object.entries(campos ?? {}).map(([k, v]) => (
          <input key={k} type="hidden" name={k} value={v} />
        ))}

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="titulo-cobro" className="text-2xl">
              Cobrar
            </h2>
            <p className="font-titulo text-4xl tabular-nums">
              {formatearDolares(totalCentavos)}
            </p>
            <p className="text-sm text-chocolate-600">
              IVA incluido en el total.
            </p>
          </div>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Volver
          </button>
        </div>

        <fieldset className="grid grid-cols-3 gap-1 rounded-2xl bg-crema-300/60 p-1">
          <legend className="sr-only">Forma de pago</legend>
          {METODOS.map((x) => (
            <button
              key={x.valor}
              type="button"
              aria-pressed={metodo === x.valor}
              onClick={() => setMetodo(x.valor)}
              className="rounded-xl px-2 py-3 text-sm font-semibold text-chocolate-600 transition-colors aria-pressed:bg-white aria-pressed:text-chocolate aria-pressed:shadow-sm"
            >
              {x.titulo}
            </button>
          ))}
        </fieldset>

        {metodo === "efectivo" && (
          <div className="space-y-3">
            <Campo
              etiqueta="Recibido"
              nombre="recibido"
              estado={estado}
              inputMode="decimal"
              sufijo="USD"
              value={recibido}
              onChange={(e) => setRecibido(e.target.value)}
              autoFocus
            />
            <div className="flex flex-wrap gap-2">
              {montosRapidos(totalCentavos).map((c, i) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setRecibido(comoTexto(c))}
                  className="rounded-full border border-chocolate/20 px-4 py-2 text-sm font-semibold tabular-nums hover:border-chocolate"
                >
                  {i === 0 ? "Exacto" : formatearDolares(c)}
                </button>
              ))}
            </div>
            {vuelto !== null && (
              <p
                className={`text-lg tabular-nums ${vuelto < 0 ? "text-fucsia-700" : ""}`}
              >
                {vuelto < 0 ? (
                  `Faltan ${formatearDolares(-vuelto)}`
                ) : (
                  <>
                    Vuelto: <strong>{formatearDolares(vuelto)}</strong>
                  </>
                )}
              </p>
            )}
          </div>
        )}

        {metodo === "tarjeta" && (
          <div className="space-y-3">
            <Campo
              etiqueta="Número de tarjeta"
              nombre="numero"
              estado={estado}
              inputMode="numeric"
              autoComplete="off"
              placeholder="4111 1111 1111 1111"
            />
            <div className="grid grid-cols-2 gap-3">
              <Campo
                etiqueta="Vence"
                nombre="vencimiento"
                estado={estado}
                placeholder="MM/AA"
                inputMode="numeric"
                autoComplete="off"
              />
              <Campo
                etiqueta="CVV"
                nombre="cvv"
                estado={estado}
                inputMode="numeric"
                autoComplete="off"
              />
            </div>
            <p className="text-xs text-chocolate-600">
              Pago simulado. Prueba: {TARJETAS_DE_PRUEBA.aprobada} (aprobada) o{" "}
              {TARJETAS_DE_PRUEBA.fondos} (rechazada).
            </p>
          </div>
        )}

        {metodo === "transferencia" && (
          <Campo
            etiqueta="Número de transferencia"
            nombre="referencia"
            estado={estado}
            ayuda="El que aparece en el comprobante del cliente."
          />
        )}

        <div className="space-y-3 border-t border-chocolate/10 pt-4">
          <label className="flex items-center justify-between gap-4">
            <span>
              <span className="block text-sm font-semibold">
                Factura con datos
              </span>
              <span className="block text-sm text-chocolate-600">
                {conDatos ? "A nombre del cliente." : "Consumidor final."}
              </span>
            </span>
            <input
              type="checkbox"
              name="conDatos"
              checked={conDatos}
              onChange={(e) => setConDatos(e.target.checked)}
              className="size-5 accent-fucsia-700"
            />
          </label>
          {conDatos && (
            <div className="space-y-3">
              <div className="grid grid-cols-[8rem_1fr] gap-3">
                <div className="space-y-1.5">
                  <label
                    htmlFor="tipoId"
                    className="block text-sm font-semibold"
                  >
                    Tipo
                  </label>
                  <select
                    id="tipoId"
                    name="tipoId"
                    className={claseCampo}
                    defaultValue="cedula"
                  >
                    <option value="cedula">Cédula</option>
                    <option value="ruc">RUC</option>
                    <option value="pasaporte">Pasaporte</option>
                  </select>
                </div>
                <Campo
                  etiqueta="Número de identificación"
                  nombre="identificacion"
                  estado={estado}
                  inputMode="numeric"
                />
              </div>
              <Campo
                etiqueta="Nombre o razón social"
                nombre="nombre"
                estado={estado}
              />
              <Campo
                etiqueta="Correo (opcional)"
                nombre="correo"
                estado={estado}
                type="email"
              />
            </div>
          )}
        </div>

        <Aviso estado={estado} />
        <div className="sticky bottom-0 -mx-5 bg-crema px-5 pt-2 pb-1 sm:-mx-7 sm:px-7">
          <button
            type="submit"
            disabled={cobrandoAhora}
            className="h-12 w-full rounded-full bg-fucsia-700 px-8 font-semibold text-white transition-[transform,background-color] hover:bg-fucsia active:scale-[0.98] disabled:cursor-wait disabled:opacity-70 sm:w-auto"
          >
            {cobrandoAhora ? (
              "Cobrando…"
            ) : (
              <>Cobrar {formatearDolares(totalCentavos)}</>
            )}
          </button>
        </div>
      </form>
    </dialog>
  );
}
