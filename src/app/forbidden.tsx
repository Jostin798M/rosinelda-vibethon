import Link from "next/link";

/** Se muestra cuando alguien con sesión entra a algo que su rol no permite (403). */
export default function SinPermiso() {
  return (
    <main className="flex flex-1 flex-col items-start justify-center gap-4 px-6 py-16 sm:mx-auto sm:max-w-lg">
      <p className="text-sm font-semibold tracking-widest text-fucsia-700 uppercase">
        Error 403
      </p>
      <h1 className="text-4xl leading-tight">
        Esta sección es solo para administración
      </h1>
      <p className="text-chocolate-600">
        Tu usuario no tiene permiso para entrar aquí. Si lo necesitas, pídeselo
        a quien administra el local.
      </p>
      <Link
        href="/panel"
        className="mt-4 rounded-full bg-fucsia-700 px-6 py-3 font-semibold text-white transition-colors hover:bg-fucsia"
      >
        Volver al panel
      </Link>
    </main>
  );
}
