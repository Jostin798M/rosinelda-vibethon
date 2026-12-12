"use client";

import { useActionState, useEffect, useState } from "react";
import { Flecha } from "@/components/ui/flecha";
import { Aviso, Campo } from "@/components/ui/formulario";
import { Avatar } from "@/components/usuarios/avatar";
import type { CajaConTurno, CajeroEnCaja } from "@/datos/cajas";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { formatearDolares } from "@/lib/dinero";
import {
  abrirCajaAccion,
  elegirCajaAccion,
  intercambiarAccion,
} from "../turno-acciones";

/**
 * Lo que se puede hacer al pasarse a otra caja:
 * - llevar: me llevo mi cajón (dinero y ventas) a una caja libre.
 * - abrir: abro una caja libre con un fondo nuevo; la mía sigue abierta.
 * - cambio: me cambio con alguien y cada quien se lleva su cajón.
 * - puesto: me cambio con alguien y el dinero se queda en cada caja.
 * - unirme: atiendo en esa caja, con su mismo cajón.
 */
type Opcion = "llevar" | "abrir" | "cambio" | "puesto" | "unirme";

const nombreCorto = (n: string) => n.split(/\s+/)[0];

const claseTarjeta =
  "flex cursor-pointer gap-3 rounded-2xl border-2 border-transparent bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] transition-colors hover:border-chocolate/20 has-checked:border-chocolate has-focus-visible:outline-2";

function Paso({ n, titulo }: { n: number; titulo: string }) {
  return (
    <h3 className="mb-3 flex items-center gap-2.5 text-lg">
      <span
        aria-hidden="true"
        className="grid size-7 shrink-0 place-items-center rounded-full bg-chocolate font-titulo text-base text-crema"
      >
        {n}
      </span>
      {titulo}
    </h3>
  );
}

/** Un círculo marcado o vacío, para que se vea cuál está elegida. */
function Marca() {
  return (
    <span
      aria-hidden="true"
      className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-chocolate/30 group-has-checked:border-chocolate group-has-checked:bg-chocolate"
    >
      <span className="size-2 rounded-full bg-crema opacity-0 group-has-checked:opacity-100" />
    </span>
  );
}

/**
 * Pasarse a otra caja, en tres pasos: a qué caja, qué pasa con el dinero
 * (solo las opciones que tienen sentido para esa caja) y una frase final
 * que dice exactamente lo que va a pasar antes de confirmar.
 */
export function CambiarCaja({
  actual,
  cajas,
  yo,
  otros,
  alTerminar,
}: {
  actual: { id: number; nombre: string };
  cajas: CajaConTurno[];
  yo: CajeroEnCaja | null;
  otros: CajeroEnCaja[];
  alTerminar: () => void;
}) {
  const destinos = cajas.filter((c) => c.id !== actual.id);
  const [cajaId, setCajaId] = useState<number | null>(
    destinos.length === 1 ? destinos[0].id : null,
  );
  const destino = destinos.find((c) => c.id === cajaId) ?? null;
  // Quién atiende en la caja elegida (sin contar a los de mi propio turno).
  const alla = destino?.turno
    ? otros.filter((o) => o.turnoId === destino.turno?.id)
    : [];
  const [conId, setConId] = useState<string | null>(null);
  const con = alla.find((o) => o.usuarioId === conId) ?? alla[0] ?? null;

  const opciones: Opcion[] = !destino
    ? []
    : !destino.turno
      ? ["llevar", "abrir"]
      : con
        ? ["cambio", "puesto", "unirme"]
        : ["unirme"];
  const [elegida, setElegida] = useState<Opcion | null>(null);
  const opcion = elegida && opciones.includes(elegida) ? elegida : opciones[0];

  const [estado, enviar, enviando] = useActionState(
    async (previo: EstadoAccion, datos: FormData): Promise<EstadoAccion> => {
      if (!destino || !opcion) return previo;
      switch (opcion) {
        case "llevar":
          datos.set("modo", "todo");
          return intercambiarAccion(`c:${destino.id}`, previo, datos);
        case "cambio":
          datos.set("modo", "todo");
          return intercambiarAccion(`u:${con?.usuarioId}`, previo, datos);
        case "puesto":
          datos.set("modo", "puesto");
          return intercambiarAccion(`u:${con?.usuarioId}`, previo, datos);
        case "abrir":
          return abrirCajaAccion(destino.id, previo, datos);
        case "unirme":
          return elegirCajaAccion(destino.id);
      }
    },
    ESTADO_INICIAL,
  );
  useEffect(() => {
    if (estado.ok) alTerminar();
  }, [estado, alTerminar]);

  if (destinos.length === 0) {
    return (
      <p className="rounded-2xl bg-papel p-5 text-chocolate-600">
        No hay otra caja. Administración puede crear otra en Ajustes{" "}
        <Flecha className="mx-0.5" /> Cajas.
      </p>
    );
  }

  const otroNombre = con ? nombreCorto(con.nombre) : "";
  const textos: Record<Opcion, { titulo: string; detalle: string }> = {
    llevar: {
      titulo: "Me llevo mi dinero",
      detalle: `Tu cajón (dinero y ventas) se va contigo a ${destino?.nombre}. ${actual.nombre} queda libre.`,
    },
    abrir: {
      titulo: `Abro ${destino?.nombre} con dinero nuevo`,
      detalle: `Empiezas con un fondo nuevo. ${actual.nombre} sigue abierta con su dinero: alguien debe cerrarla.`,
    },
    cambio: {
      titulo: `Me cambio con ${otroNombre}, cada quien con su dinero`,
      detalle: `Tú te llevas tu cajón y ${otroNombre} el suyo. Cada uno cuadra lo suyo al cerrar. Es lo más común.`,
    },
    puesto: {
      titulo: `Me cambio con ${otroNombre}, el dinero se queda`,
      detalle:
        "Solo cambian las personas: el dinero se queda en cada caja. Cada factura dice quién cobró.",
    },
    unirme: {
      titulo: con
        ? `Atiendo junto a ${otroNombre}`
        : `Atiendo en ${destino?.nombre}`,
      detalle: `Cobras en ${destino?.nombre} con su mismo cajón. ${actual.nombre} sigue abierta.`,
    },
  };
  const confirmar: Record<Opcion, string> = {
    llevar: `Pasarme a ${destino?.nombre} con mi dinero`,
    abrir: `Abrir ${destino?.nombre} y pasarme`,
    cambio: `Cambiarme con ${otroNombre}`,
    puesto: `Cambiarme con ${otroNombre}`,
    unirme: `Pasarme a ${destino?.nombre}`,
  };

  return (
    <form action={enviar} className="space-y-6">
      <section>
        <Paso n={1} titulo="¿A qué caja vas?" />
        <fieldset>
          <legend className="sr-only">Caja de destino</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {destinos.map((c) => {
              const gente = c.turno
                ? otros.filter((o) => o.turnoId === c.turno?.id)
                : [];
              return (
                <label key={c.id} className={`group ${claseTarjeta}`}>
                  <input
                    type="radio"
                    name="caja-destino"
                    value={c.id}
                    checked={cajaId === c.id}
                    onChange={() => {
                      setCajaId(c.id);
                      setElegida(null);
                      setConId(null);
                    }}
                    className="sr-only"
                  />
                  <Marca />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-2">
                      <span className="font-titulo text-xl">{c.nombre}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${c.turno ? "bg-verde/15 text-verde" : "bg-crema-300 text-chocolate-600"}`}
                      >
                        {c.turno ? "Abierta" : "Libre"}
                      </span>
                    </span>
                    <span className="mt-1 flex items-center gap-2 text-sm text-chocolate-600">
                      {gente.length > 0 ? (
                        <>
                          <span className="flex -space-x-2">
                            {gente.map((g) => (
                              <Avatar
                                key={g.usuarioId}
                                avatar={g.avatar}
                                nombre={g.nombre}
                                className="size-7 text-xs ring-2 ring-papel"
                              />
                            ))}
                          </span>
                          Atiende{" "}
                          {gente.map((g) => nombreCorto(g.nombre)).join(" y ")}
                        </>
                      ) : c.turno ? (
                        "Abierta, sin nadie atendiendo"
                      ) : (
                        "Nadie la está usando"
                      )}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      {destino && opcion && (
        <section
          key={destino.id}
          className="animate-[aparecer_0.2s_var(--ease-suave)]"
        >
          <Paso n={2} titulo="¿Qué pasa con tu dinero?" />
          {alla.length > 1 && (
            <fieldset className="mb-3">
              <legend className="mb-2 text-sm font-semibold">
                ¿Con quién?
              </legend>
              <div className="flex flex-wrap gap-2">
                {alla.map((o) => (
                  <label
                    key={o.usuarioId}
                    className="flex cursor-pointer items-center gap-2 rounded-full border border-chocolate/20 py-1 pr-4 pl-1 text-sm font-semibold has-checked:border-chocolate has-checked:bg-chocolate has-checked:text-crema"
                  >
                    <input
                      type="radio"
                      name="con-quien"
                      value={o.usuarioId}
                      checked={con?.usuarioId === o.usuarioId}
                      onChange={() => setConId(o.usuarioId)}
                      className="sr-only"
                    />
                    <Avatar
                      avatar={o.avatar}
                      nombre={o.nombre}
                      className="size-7 text-xs"
                    />
                    {o.nombre}
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <fieldset>
            <legend className="sr-only">Qué pasa con el dinero</legend>
            <div className="space-y-2">
              {opciones.map((o) => (
                <label key={o} className={`group ${claseTarjeta}`}>
                  <input
                    type="radio"
                    name="opcion"
                    value={o}
                    checked={opcion === o}
                    onChange={() => setElegida(o)}
                    className="sr-only"
                  />
                  <Marca />
                  <span>
                    <span className="block font-semibold">
                      {textos[o].titulo}
                    </span>
                    <span className="block text-sm text-chocolate-600">
                      {textos[o].detalle}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          {opcion === "abrir" && (
            <div className="mt-4">
              <Campo
                etiqueta="Fondo para dar vuelto"
                nombre="fondo"
                sufijo="USD"
                inputMode="decimal"
                placeholder="20,00"
                ayuda={`El efectivo que pones en el cajón de ${destino.nombre} al empezar.`}
                estado={estado}
              />
            </div>
          )}
          {opcion === "puesto" && con && (
            <div className="mt-4 space-y-2">
              <div className="grid gap-4 sm:grid-cols-2">
                <Campo
                  etiqueta={`Tú llevas a ${destino.nombre}`}
                  nombre="llevo"
                  sufijo="USD"
                  inputMode="decimal"
                  placeholder="0,00"
                  estado={estado}
                />
                <Campo
                  etiqueta={`${otroNombre} lleva a ${actual.nombre}`}
                  nombre="trae"
                  sufijo="USD"
                  inputMode="decimal"
                  placeholder="0,00"
                  estado={estado}
                />
              </div>
              <p className="text-sm text-chocolate-600">
                Déjalo vacío si nadie se lleva efectivo. Si alguien lo hace, se
                anota y las dos cajas cuadran.
              </p>
            </div>
          )}
        </section>
      )}

      {destino && opcion && (
        <section className="animate-[aparecer_0.2s_var(--ease-suave)]">
          <Paso n={3} titulo="Revisa y confirma" />
          <div className="flex items-center gap-3 rounded-2xl bg-fucsia-50 p-4">
            {yo && (
              <Avatar
                avatar={yo.avatar}
                nombre={yo.nombre}
                className="size-11"
              />
            )}
            <p className="text-sm">
              <Resumen
                opcion={opcion}
                desde={actual.nombre}
                hacia={destino.nombre}
                con={otroNombre}
                yo={yo}
              />
            </p>
          </div>
          <div className="mt-4">
            <Aviso estado={estado} />
          </div>
          <button
            type="submit"
            disabled={enviando}
            className="mt-2 h-14 w-full rounded-full bg-fucsia-700 px-6 text-lg font-semibold text-white transition-transform active:scale-[0.98] disabled:opacity-60"
          >
            {enviando ? "Cambiando…" : confirmar[opcion]}
          </button>
        </section>
      )}
    </form>
  );
}

/** La frase final: qué va a pasar, con las cajas en negrita. */
function Resumen({
  opcion,
  desde,
  hacia,
  con,
  yo,
}: {
  opcion: Opcion;
  desde: string;
  hacia: string;
  con: string;
  yo: CajeroEnCaja | null;
}) {
  const lleva = yo
    ? ` (${yo.ventas === 1 ? "1 venta" : `${yo.ventas} ventas`}, ${formatearDolares(yo.totalCentavos)})`
    : "";
  switch (opcion) {
    case "llevar":
      return (
        <>
          Te pasas de {desde} a <strong>{hacia}</strong> con tu dinero y tus
          ventas{lleva}. {desde} queda libre.
        </>
      );
    case "abrir":
      return (
        <>
          Abres <strong>{hacia}</strong> con el fondo que escribas y cobras ahí.{" "}
          {desde} sigue abierta.
        </>
      );
    case "cambio":
      return (
        <>
          Tú pasas a <strong>{hacia}</strong> con tu cajón{lleva} y {con} pasa a{" "}
          <strong>{desde}</strong> con el suyo.
        </>
      );
    case "puesto":
      return (
        <>
          Tú pasas a <strong>{hacia}</strong> y {con} a <strong>{desde}</strong>
          . El dinero se queda donde está.
        </>
      );
    case "unirme":
      return (
        <>
          Desde ahora cobras en <strong>{hacia}</strong>
          {con ? ` junto a ${con}` : ""}. {desde} sigue abierta.
        </>
      );
  }
}
