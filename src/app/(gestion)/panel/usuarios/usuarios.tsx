"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import { paso } from "@/components/movimiento/paso";
import { NOMBRE_ROL } from "@/components/panel/navegacion";
import { Aviso, BotonGuardar, Campo } from "@/components/ui/formulario";
import { AVATARES, Avatar } from "@/components/usuarios/avatar";
import type { UsuarioPanel } from "@/datos/usuarios";
import { ESTADO_INICIAL, type EstadoAccion } from "@/lib/acciones";
import { CasillaSeleccion } from "../inventario/seleccion";
import {
  cambiarActivoAccion,
  cambiarContrasenaAccion,
  crearUsuarioAccion,
  editarUsuarioAccion,
} from "./acciones";

type Dialogo =
  | { tipo: "nuevo" }
  | { tipo: "editar"; usuario: UsuarioPanel }
  | { tipo: "contrasena"; usuario: UsuarioPanel };

/** Contraseña al azar, fácil de dictar: sin 0/O ni 1/l. */
function generarContrasena() {
  const letras = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const azar = crypto.getRandomValues(new Uint32Array(12));
  const texto = Array.from(azar, (n) => letras[n % letras.length]).join("");
  return `${texto.slice(0, 4)}-${texto.slice(4, 8)}-${texto.slice(8)}`;
}

export function Usuarios({
  usuarios,
  yoId,
}: {
  usuarios: UsuarioPanel[];
  yoId: string;
}) {
  const [dialogo, setDialogo] = useState<Dialogo | null>(null);
  const [aviso, setAviso] = useState<EstadoAccion>(ESTADO_INICIAL);

  return (
    <div className="space-y-4">
      <Aviso estado={aviso} />
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <li className="entrada" style={paso(1)}>
          <button
            type="button"
            onClick={() => setDialogo({ tipo: "nuevo" })}
            className="flex h-full w-full items-center gap-4 rounded-3xl border-2 border-dashed border-chocolate/20 p-4 font-semibold text-chocolate-600 transition-colors hover:border-fucsia-700 hover:text-fucsia-700 sm:grid sm:min-h-64 sm:place-items-center sm:p-6"
          >
            <span className="flex items-center gap-4 sm:block sm:text-center">
              <span
                aria-hidden="true"
                className="grid size-14 shrink-0 place-items-center rounded-full bg-crema-300/60 text-2xl sm:mx-auto sm:mb-3 sm:size-16 sm:text-3xl"
              >
                +
              </span>
              Agregar usuario
            </span>
          </button>
        </li>
        {usuarios.map((u, i) => (
          <TarjetaUsuario
            key={u.id}
            u={u}
            esYo={u.id === yoId}
            indice={i + 2}
            alEditar={() => setDialogo({ tipo: "editar", usuario: u })}
            alContrasena={() => setDialogo({ tipo: "contrasena", usuario: u })}
            alAvisar={setAviso}
          />
        ))}
      </ul>

      {dialogo && (
        <DialogoUsuario
          key={
            dialogo.tipo === "nuevo"
              ? "nuevo"
              : `${dialogo.tipo}-${dialogo.usuario.id}`
          }
          dialogo={dialogo}
          esYo={dialogo.tipo !== "nuevo" && dialogo.usuario.id === yoId}
          alCerrar={() => setDialogo(null)}
          alTerminar={(e) => {
            setAviso(e);
            setDialogo(null);
          }}
        />
      )}
    </div>
  );
}

function TarjetaUsuario({
  u,
  esYo,
  indice,
  alEditar,
  alContrasena,
  alAvisar,
}: {
  u: UsuarioPanel;
  esYo: boolean;
  indice: number;
  alEditar: () => void;
  alContrasena: () => void;
  alAvisar: (e: EstadoAccion) => void;
}) {
  const [ocupado, iniciar] = useTransition();
  return (
    <li
      className="entrada"
      style={paso(indice)}
      aria-label={`${u.nombre}, ${NOMBRE_ROL[u.rol] ?? u.rol}${u.activo ? "" : ", desactivado"}`}
    >
      <article
        className={`relative grid h-full grid-cols-[auto_1fr] items-center gap-x-4 rounded-3xl bg-papel p-4 shadow-[0_0_0_1px_rgb(61_28_12/0.08)] sm:flex sm:flex-col sm:p-6 sm:text-center ${u.activo ? "" : "opacity-60"}`}
      >
        {/* No se puede eliminar la propia cuenta. */}
        {!esYo && <CasillaSeleccion clave={`u:${u.id}`} nombre={u.nombre} />}
        <div className="relative row-span-2 self-start sm:self-auto">
          <Avatar
            avatar={u.avatar}
            nombre={u.nombre}
            className="size-16 text-xl shadow-[0_10px_24px_-14px_rgb(61_28_12/0.6)] sm:size-24 sm:text-3xl"
          />
          {u.caja && u.activo && (
            <span className="absolute -right-2 -bottom-1 rounded-full bg-verde px-2 py-0.5 text-xs font-semibold text-crema ring-2 ring-papel">
              {u.caja}
            </span>
          )}
        </div>
        <div className="min-w-0 sm:contents">
          <h2 className="font-titulo text-xl leading-tight sm:mt-4">
            {u.nombre}
            {esYo && (
              <span className="ml-1.5 align-middle text-xs font-semibold text-fucsia-700">
                (tú)
              </span>
            )}
          </h2>
          <p className="mt-0.5 max-w-full truncate text-sm text-chocolate-600">
            {u.correo}
          </p>
          <div className="mt-2 flex flex-wrap gap-1.5 sm:mt-3 sm:justify-center">
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${u.rol === "admin" ? "bg-chocolate text-crema" : "bg-crema-300 text-chocolate"}`}
            >
              {NOMBRE_ROL[u.rol] ?? u.rol}
            </span>
            {!u.activo && (
              <span className="rounded-full bg-fucsia-50 px-2.5 py-0.5 text-xs font-semibold text-fucsia-700">
                Desactivado
              </span>
            )}
          </div>
        </div>
        <div className="col-start-2 -ml-3 flex flex-wrap gap-1 pt-2 sm:mt-auto sm:ml-0 sm:justify-center sm:pt-5">
          <button
            type="button"
            onClick={alEditar}
            aria-label={`Editar a ${u.nombre}`}
            className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-crema-300/60"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={alContrasena}
            aria-label={`Cambiar la contraseña de ${u.nombre}`}
            className="rounded-full px-3 py-1.5 text-sm font-semibold hover:bg-crema-300/60"
          >
            Contraseña
          </button>
          {!esYo && (
            <button
              type="button"
              disabled={ocupado}
              onClick={() =>
                iniciar(async () =>
                  alAvisar(await cambiarActivoAccion(u.id, !u.activo)),
                )
              }
              aria-label={`${u.activo ? "Desactivar" : "Activar"} a ${u.nombre}`}
              className="rounded-full px-3 py-1.5 text-sm font-semibold text-chocolate-600 hover:text-fucsia-700 disabled:opacity-60"
            >
              {u.activo ? "Desactivar" : "Activar"}
            </button>
          )}
        </div>
      </article>
    </li>
  );
}

function CampoContrasena({ estado }: { estado: EstadoAccion }) {
  const [valor, setValor] = useState("");
  const [ver, setVer] = useState(false);
  return (
    <div className="space-y-2">
      <Campo
        etiqueta="Contraseña"
        nombre="contrasena"
        type={ver ? "text" : "password"}
        autoComplete="new-password"
        value={valor}
        onChange={(e) => setValor(e.target.value)}
        estado={estado}
        ayuda="Al menos 10 caracteres. Dísela a la persona en privado."
      />
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => {
            setValor(generarContrasena());
            setVer(true);
          }}
          className="rounded-full border border-chocolate/20 px-3 py-1.5 text-sm font-semibold hover:border-chocolate"
        >
          Generar una
        </button>
        <button
          type="button"
          onClick={() => setVer((v) => !v)}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
        >
          {ver ? "Ocultar" : "Mostrar"}
        </button>
      </div>
    </div>
  );
}

function ElegirAvatar({
  nombre,
  inicial,
}: {
  nombre: string;
  inicial: string | null;
}) {
  const [elegido, setElegido] = useState(inicial ?? "");
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-semibold">Foto de perfil</legend>
      <div className="grid grid-cols-5 gap-2 sm:grid-cols-7">
        {[{ slug: "", nombre: "Iniciales" }, ...AVATARES].map((a) => (
          <label
            key={a.slug || "iniciales"}
            title={a.nombre}
            className="grid cursor-pointer place-items-center rounded-full p-1 ring-2 ring-transparent transition-[transform,box-shadow] hover:scale-105 has-checked:ring-fucsia-700 has-focus-visible:outline-2"
          >
            <input
              type="radio"
              name="avatar"
              value={a.slug}
              checked={elegido === a.slug}
              onChange={() => setElegido(a.slug)}
              aria-label={a.nombre}
              className="sr-only"
            />
            <Avatar
              avatar={a.slug || null}
              nombre={nombre || "?"}
              className="size-12 text-base"
            />
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function DialogoUsuario({
  dialogo,
  esYo,
  alCerrar,
  alTerminar,
}: {
  dialogo: Dialogo;
  esYo: boolean;
  alCerrar: () => void;
  alTerminar: (e: EstadoAccion) => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const u = dialogo.tipo === "nuevo" ? null : dialogo.usuario;
  const accion =
    dialogo.tipo === "nuevo"
      ? crearUsuarioAccion
      : dialogo.tipo === "editar"
        ? editarUsuarioAccion.bind(null, dialogo.usuario.id)
        : cambiarContrasenaAccion.bind(null, dialogo.usuario.id);
  const [estado, enviar] = useActionState(accion, ESTADO_INICIAL);
  const [nombre, setNombre] = useState(
    estado.valores?.nombre ?? u?.nombre ?? "",
  );
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  useEffect(() => {
    if (estado.ok) alTerminar(estado);
  }, [estado, alTerminar]);

  const titulo =
    dialogo.tipo === "nuevo"
      ? "Agregar usuario"
      : dialogo.tipo === "editar"
        ? `Editar a ${u?.nombre}`
        : `Contraseña de ${u?.nombre}`;
  const rolInicial = estado.valores?.rol ?? u?.rol ?? "cajero";

  return (
    <dialog
      ref={ref}
      onClose={alCerrar}
      aria-label={titulo}
      className="m-auto max-h-[100dvh] w-full max-w-xl overflow-y-auto rounded-none bg-crema p-0 text-chocolate backdrop:bg-velo/60 open:animate-[aparecer_0.25s_var(--ease-suave)] sm:max-h-[92dvh] sm:rounded-3xl"
    >
      <form action={enviar} noValidate className="space-y-5 p-5 sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <h2 className="text-2xl">{titulo}</h2>
          <button
            type="button"
            onClick={alCerrar}
            className="rounded-full px-3 py-2 text-sm font-semibold text-chocolate-600 hover:bg-crema-300/60"
          >
            Cancelar
          </button>
        </div>

        {dialogo.tipo === "contrasena" ? (
          <CampoContrasena estado={estado} />
        ) : (
          <>
            <ElegirAvatar
              nombre={nombre}
              inicial={estado.valores?.avatar ?? u?.avatar ?? null}
            />
            <Campo
              etiqueta="Nombre y apellido"
              nombre="nombre"
              estado={estado}
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              autoComplete="off"
            />
            {dialogo.tipo === "nuevo" && (
              <>
                <Campo
                  etiqueta="Correo"
                  nombre="correo"
                  type="email"
                  estado={estado}
                  autoComplete="off"
                  ayuda="Con este correo entra al panel."
                />
                <CampoContrasena estado={estado} />
              </>
            )}
            <fieldset disabled={esYo}>
              <legend className="mb-2 text-sm font-semibold">Rol</legend>
              <div className="grid grid-cols-2 gap-1 rounded-2xl bg-crema-300/60 p-1">
                {(
                  [
                    ["cajero", "Caja", "Vende, cobra y cuadra su caja"],
                    ["admin", "Administración", "Todo, incluso usuarios"],
                  ] as const
                ).map(([valor, texto, ayuda]) => (
                  <label
                    key={valor}
                    className="cursor-pointer rounded-xl px-3 py-2.5 text-center text-chocolate-600 transition-colors has-checked:bg-papel has-checked:text-chocolate has-checked:shadow-sm has-disabled:cursor-not-allowed has-focus-visible:outline-2"
                  >
                    <input
                      type="radio"
                      name="rol"
                      value={valor}
                      defaultChecked={rolInicial === valor}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold">{texto}</span>
                    <span className="block text-xs">{ayuda}</span>
                  </label>
                ))}
              </div>
              {esYo && (
                <p className="mt-1.5 text-sm text-chocolate-600">
                  No puedes cambiar tu propio rol.
                </p>
              )}
              {/* Un fieldset deshabilitado no envía su valor. */}
              {esYo && <input type="hidden" name="rol" value={rolInicial} />}
            </fieldset>
          </>
        )}

        <Aviso estado={estado} />
        <BotonGuardar>
          {dialogo.tipo === "nuevo"
            ? "Agregar usuario"
            : dialogo.tipo === "editar"
              ? "Guardar cambios"
              : "Cambiar contraseña"}
        </BotonGuardar>
      </form>
    </dialog>
  );
}
