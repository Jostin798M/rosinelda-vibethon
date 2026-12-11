"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { SelloBanco } from "@/components/bancos/sello-banco";
import {
  Aviso,
  BotonGuardar,
  Campo,
  Interruptor,
} from "@/components/ui/formulario";
import type { CuentaBancaria } from "@/datos/cuentas-bancarias";
import { ESTADO_INICIAL } from "@/lib/acciones";
import {
  BANCOS,
  bancoDe,
  CUENTA_DE_TIPO,
  NOMBRE_TIPO_CUENTA,
  TIPOS_CUENTA,
} from "@/lib/bancos";
import { guardarCuentaAccion, quitarCuentaAccion } from "./acciones";

/**
 * Cuentas para transferencias: administración las agrega, edita, pausa y
 * quita. Caja las ve al cobrar con transferencia.
 */
export function CuentasBancarias({ cuentas }: { cuentas: CuentaBancaria[] }) {
  // null = cerrado; "nueva" = agregar; número = editar esa cuenta.
  const [editando, setEditando] = useState<number | "nueva" | null>(null);
  const cuenta =
    typeof editando === "number"
      ? cuentas.find((c) => c.id === editando)
      : undefined;

  return (
    <div className="space-y-4">
      <ul className="grid gap-3 sm:grid-cols-2">
        {cuentas.map((c) => (
          <TarjetaCuenta
            key={c.id}
            cuenta={c}
            alEditar={() => setEditando(c.id)}
          />
        ))}
        <li>
          <button
            type="button"
            onClick={() => setEditando("nueva")}
            className="grid h-full min-h-40 w-full place-items-center rounded-3xl border-2 border-dashed border-chocolate/20 p-5 font-semibold text-chocolate-600 transition-colors hover:border-fucsia-700 hover:text-fucsia-700"
          >
            <span className="text-center">
              <span aria-hidden className="block text-3xl leading-none">
                +
              </span>
              Agregar cuenta
            </span>
          </button>
        </li>
      </ul>

      {editando !== null && (
        <DialogoCuenta
          key={String(editando)}
          cuenta={cuenta}
          alCerrar={() => setEditando(null)}
        />
      )}
    </div>
  );
}

function TarjetaCuenta({
  cuenta: c,
  alEditar,
}: {
  cuenta: CuentaBancaria;
  alEditar: () => void;
}) {
  const [confirmar, setConfirmar] = useState(false);
  const [quitando, iniciar] = useTransition();
  const banco = bancoDe(c.banco);
  return (
    <li
      className={`relative flex flex-col gap-4 overflow-hidden rounded-3xl bg-papel p-5 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] ${c.activa ? "" : "opacity-60"}`}
    >
      {/* Franja con el color del banco */}
      <span
        aria-hidden
        className="absolute inset-y-0 left-0 w-1.5"
        style={{ backgroundColor: banco.fondo }}
      />
      <div className="flex items-center gap-3">
        <SelloBanco banco={c.banco} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{banco.nombre}</p>
          <p className="text-sm text-chocolate-600">
            {CUENTA_DE_TIPO[c.tipo]}
            {!c.activa && " · Pausada"}
          </p>
        </div>
      </div>
      <p className="font-mono text-xl tracking-wider tabular-nums">
        {c.numero}
      </p>
      <p className="text-sm text-chocolate-600">
        {c.titular} · {c.identificacion}
        {c.correo && (
          <>
            <br />
            {c.correo}
          </>
        )}
      </p>
      <div className="mt-auto flex flex-wrap gap-2">
        <button
          type="button"
          onClick={alEditar}
          aria-label={`Editar cuenta de ${banco.nombre} ${c.numero}`}
          className="boton-suave"
        >
          Editar
        </button>
        {confirmar ? (
          <>
            <button
              type="button"
              disabled={quitando}
              onClick={() => iniciar(() => quitarCuentaAccion(c.id))}
              className="rounded-full bg-fucsia-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60"
            >
              {quitando ? "Quitando…" : "Sí, quitar"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmar(false)}
              className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600"
            >
              No
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmar(true)}
            aria-label={`Quitar cuenta de ${banco.nombre} ${c.numero}`}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700"
          >
            Quitar
          </button>
        )}
      </div>
    </li>
  );
}

function DialogoCuenta({
  cuenta,
  alCerrar,
}: {
  cuenta?: CuentaBancaria;
  alCerrar: () => void;
}) {
  const dialogo = useRef<HTMLDialogElement>(null);
  const [estado, accion] = useActionState(
    guardarCuentaAccion.bind(null, cuenta?.id ?? null),
    ESTADO_INICIAL,
  );
  const v = (campo: string, original = "") =>
    estado.valores?.[campo] ?? original;
  const bancoElegido = v("banco", cuenta?.banco ?? "");
  const tipoElegido = v("tipo", cuenta?.tipo ?? "ahorros");

  useEffect(() => {
    dialogo.current?.showModal();
  }, []);
  useEffect(() => {
    if (estado.ok) alCerrar();
  }, [estado, alCerrar]);

  return (
    <dialog
      ref={dialogo}
      onClose={alCerrar}
      aria-labelledby="titulo-cuenta"
      className="m-auto max-h-[100dvh] w-full max-w-xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-chocolate/50 backdrop:backdrop-blur-sm open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <form action={accion} noValidate className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 id="titulo-cuenta" className="text-2xl">
            {cuenta ? "Editar cuenta" : "Agregar cuenta"}
          </h2>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
        </div>

        <fieldset className="space-y-2">
          <legend className="mb-2 text-sm font-semibold">Banco</legend>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {BANCOS.map((b) => (
              <label
                key={b.slug}
                className="flex cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-transparent bg-papel p-2 text-sm leading-tight font-semibold shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors hover:border-chocolate/20 has-checked:border-fucsia-700 has-checked:bg-fucsia-50 has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="banco"
                  value={b.slug}
                  defaultChecked={bancoElegido === b.slug}
                  className="sr-only"
                />
                <SelloBanco banco={b.slug} className="size-9 text-xs" />
                {b.nombre.replace(/^Banco (del |de )?/, "")}
              </label>
            ))}
          </div>
          {estado.errores?.banco && (
            <p className="text-sm text-fucsia-700">{estado.errores.banco}</p>
          )}
        </fieldset>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Tipo de cuenta</legend>
          <div className="grid grid-cols-2 gap-1 rounded-2xl bg-crema-300/60 p-1">
            {TIPOS_CUENTA.map((t) => (
              <label
                key={t}
                className="cursor-pointer rounded-xl px-2 py-2.5 text-center text-sm font-semibold text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-focus-visible:outline-2"
              >
                <input
                  type="radio"
                  name="tipo"
                  value={t}
                  defaultChecked={tipoElegido === t}
                  className="sr-only"
                />
                {NOMBRE_TIPO_CUENTA[t]}
              </label>
            ))}
          </div>
        </fieldset>

        <Campo
          etiqueta="Número de cuenta"
          nombre="numero"
          estado={estado}
          inputMode="numeric"
          autoComplete="off"
          defaultValue={cuenta?.numero}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo
            etiqueta="Titular"
            nombre="titular"
            estado={estado}
            defaultValue={cuenta?.titular}
          />
          <Campo
            etiqueta="Cédula o RUC del titular"
            nombre="identificacion"
            estado={estado}
            inputMode="numeric"
            defaultValue={cuenta?.identificacion}
          />
        </div>
        <Campo
          etiqueta="Correo para el comprobante (opcional)"
          nombre="correo"
          type="email"
          estado={estado}
          defaultValue={cuenta?.correo ?? ""}
        />
        <Interruptor
          etiqueta="Mostrar en caja"
          nombre="activa"
          ayuda="Si la apagas, caja no la ve, pero no se borra."
          defaultChecked={
            estado.valores
              ? estado.valores.activa === "on"
              : (cuenta?.activa ?? true)
          }
        />

        <Aviso estado={estado} />
        <BotonGuardar>
          {cuenta ? "Guardar cambios" : "Agregar cuenta"}
        </BotonGuardar>
      </form>
    </dialog>
  );
}
