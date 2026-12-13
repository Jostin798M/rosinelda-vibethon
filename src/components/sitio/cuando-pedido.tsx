"use client";

import { useState } from "react";
import { Selector } from "@/components/ui/selector";
import { SelectorFecha } from "@/components/ui/selector-fecha";
import { deDiaDeEcuador, diaDeEcuador } from "@/lib/fechas";

const PASO = 15; // minutos entre una hora y la siguiente
const MARGEN = 30; // lo que tarda el local en tenerlo listo
const DIAS = 7; // cuántos días adelante se puede programar

const aMinutos = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
};
const aTexto = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;

/**
 * Las horas que se pueden elegir ese día: dentro del horario del local
 * («de 09:00 a 19:45»), cada 15 minutos, y si es hoy, desde dentro de
 * media hora. Sin horario se usa de 09:00 a 19:00.
 */
export function horasDelDia(
  dia: string,
  horario: string | null,
  ahora = new Date(),
) {
  const horas = horario?.match(/\d{1,2}:\d{2}/g);
  const abre = aMinutos(horas?.[0] ?? "09:00");
  const cierra = aMinutos(horas?.[1] ?? "19:00");
  let desde = abre;
  if (dia === diaDeEcuador(ahora)) {
    const ecuador = new Date(ahora.getTime() - 5 * 3_600_000);
    const ya = ecuador.getUTCHours() * 60 + ecuador.getUTCMinutes() + MARGEN;
    desde = Math.max(abre, Math.ceil(ya / PASO) * PASO);
  }
  const lista: string[] = [];
  // La última hora deja un margen antes de cerrar.
  for (let m = desde; m <= cierra - PASO; m += PASO) lista.push(aTexto(m));
  return lista;
}

function sumarDias(dia: string, n: number) {
  const f = deDiaDeEcuador(dia);
  return f ? diaDeEcuador(f.getTime() + n * 86_400_000) : dia;
}

/** «hoy», «mañana» o «sábado 19 de diciembre». */
export function nombreDelDia(dia: string, ahora = new Date()) {
  const hoy = diaDeEcuador(ahora);
  if (dia === hoy) return "hoy";
  if (dia === sumarDias(hoy, 1)) return "mañana";
  const f = deDiaDeEcuador(dia);
  return f
    ? f.toLocaleDateString("es-EC", {
        weekday: "long",
        day: "numeric",
        month: "long",
        timeZone: "America/Guayaquil",
      })
    : dia;
}

/**
 * ¿Cuándo? «Lo antes posible» o un día y una hora de la lista: el cliente
 * no escribe la hora a mano. Envía en el formulario el campo «cuando»
 * («Lo antes posible» o «hoy a las 16:30»); vacío si falta elegir la hora.
 */
export function CuandoPedido({
  horario,
  entrega,
}: {
  horario: string | null;
  entrega: "retiro" | "domicilio";
}) {
  const hoy = diaDeEcuador();
  const primerDia =
    horasDelDia(hoy, horario).length > 0 ? hoy : sumarDias(hoy, 1);
  const [programar, setProgramar] = useState(false);
  const [dia, setDia] = useState(primerDia);
  const [hora, setHora] = useState("");
  const horas = horasDelDia(dia, horario);
  const abiertoHoy = primerDia === hoy;

  const cuando = !programar
    ? "Lo antes posible"
    : hora
      ? `${nombreDelDia(dia)} a las ${hora}`
      : "";

  return (
    <fieldset>
      <legend className="font-semibold">
        {entrega === "retiro" ? "¿Cuándo pasas?" : "¿Para cuándo?"}
      </legend>
      <div className="mt-1.5 grid grid-cols-2 gap-2">
        {[
          [false, abiertoHoy ? "Lo antes posible" : "Apenas abran"],
          [true, "Elegir día y hora"],
        ].map(([valor, texto]) => (
          <label
            key={String(valor)}
            className="flex cursor-pointer items-center justify-center rounded-2xl border-2 border-chocolate/15 bg-papel px-3 py-2.5 text-center font-semibold has-checked:border-fucsia-700 has-checked:bg-fucsia-700 has-checked:text-white"
          >
            <input
              type="radio"
              name="cuando-modo"
              checked={programar === valor}
              onChange={() => setProgramar(valor as boolean)}
              className="sr-only"
            />
            {texto}
          </label>
        ))}
      </div>
      {programar && (
        <div className="mt-3 grid grid-cols-2 gap-2">
          <SelectorFecha
            etiqueta="Día"
            valor={dia}
            alCambiar={(d) => {
              if (!d) return;
              setDia(d);
              if (!horasDelDia(d, horario).includes(hora)) setHora("");
            }}
            min={primerDia}
            max={sumarDias(hoy, DIAS - 1)}
          />
          <Selector
            etiqueta="Hora"
            opciones={horas.map((h) => ({ valor: h, texto: h }))}
            valor={hora}
            alCambiar={setHora}
            placeholder={horas.length ? "Hora" : "Sin horas"}
            invalido={programar && !hora}
          />
        </div>
      )}
      <input type="hidden" name="cuando" value={cuando} />
      {/* Para la caja: el día y la hora exactos (hora de Ecuador). */}
      <input
        type="hidden"
        name="para"
        value={programar && hora ? `${dia}T${hora}` : ""}
      />
      {programar && !hora && (
        <p className="mt-1.5 text-sm text-chocolate-700">
          Elige una hora de la lista.
        </p>
      )}
    </fieldset>
  );
}
