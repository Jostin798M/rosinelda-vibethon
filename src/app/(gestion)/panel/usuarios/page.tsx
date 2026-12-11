import { Escena } from "@/components/movimiento/escena";
import { listarUsuarios } from "@/datos/usuarios";
import { db } from "@/db";
import { exigirPermiso } from "@/lib/sesion";
import { Usuarios } from "./usuarios";

export const metadata = { title: "Usuarios" };

export default async function PaginaUsuarios() {
  const { user } = await exigirPermiso("usuarios:gestionar");
  const usuarios = await listarUsuarios(db);
  return (
    <Escena>
      <section className="max-w-6xl">
        <div className="entrada mb-8">
          <h1 className="text-4xl">Usuarios</h1>
          <p className="mt-2 max-w-2xl text-chocolate-600">
            Quién puede entrar al panel y con qué rol. Cada persona elige su
            dibujo de la heladería como foto de perfil.
          </p>
        </div>
        <div className="entrada [--paso:1]">
          <Usuarios usuarios={usuarios} yoId={user.id} />
        </div>
      </section>
    </Escena>
  );
}
