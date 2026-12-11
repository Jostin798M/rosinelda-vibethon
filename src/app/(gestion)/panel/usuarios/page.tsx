import { asc } from "drizzle-orm";
import { Suspense } from "react";
import { Escena } from "@/components/movimiento/escena";
import { paso } from "@/components/movimiento/paso";
import { NOMBRE_ROL } from "@/components/panel/navegacion";
import { db } from "@/db";
import { usuario } from "@/db/esquema";
import { exigirPermiso } from "@/lib/sesion";

export const metadata = { title: "Usuarios" };

async function ListaUsuarios() {
  await exigirPermiso("usuarios:gestionar");
  const usuarios = await db
    .select({
      id: usuario.id,
      nombre: usuario.name,
      correo: usuario.email,
      rol: usuario.role,
    })
    .from(usuario)
    .orderBy(asc(usuario.role), asc(usuario.name));

  return (
    <ul className="divide-y divide-chocolate/10 rounded-2xl border border-chocolate/10 bg-white">
      {usuarios.map((u, i) => (
        <li
          key={u.id}
          style={paso(i + 2)}
          className="entrada flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-5 py-4"
        >
          <div>
            <p className="font-semibold">{u.nombre}</p>
            <p className="text-sm text-chocolate-600">{u.correo}</p>
          </div>
          <span className="rounded-full bg-crema-200 px-3 py-1 text-sm">
            {NOMBRE_ROL[u.rol]}
          </span>
        </li>
      ))}
    </ul>
  );
}

export default function Usuarios() {
  return (
    <Escena>
      <section className="max-w-3xl">
        <div className="entrada">
          <h1 className="text-4xl">Usuarios</h1>
          <p className="mt-2 mb-8 text-chocolate-600">
            Personas con acceso al panel y su rol.
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <Suspense
            fallback={
              <div
                aria-hidden
                className="h-40 animate-pulse rounded-2xl bg-crema-300/60"
              />
            }
          >
            <ListaUsuarios />
          </Suspense>
        </div>
      </section>
    </Escena>
  );
}
