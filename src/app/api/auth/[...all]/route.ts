import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

const manejador = toNextJsHandler(auth);

/**
 * Solo las rutas de Better Auth que usa el navegador. Las de
 * administración (cambiar contraseñas, roles, borrar o suplantar
 * usuarios) quedan cerradas por HTTP: el panel las usa desde el servidor
 * con sus propias reglas (permisos, último admin, cuentas de demostración),
 * y así nadie se las salta llamando a la API directamente.
 */
const PERMITIDAS = {
  GET: new Set(["/get-session", "/ok"]),
  POST: new Set(["/sign-in/email", "/sign-out"]),
};

function ruta(request: Request) {
  return new URL(request.url).pathname.replace(/^\/api\/auth/, "");
}

const noExiste = () => new Response("No existe.", { status: 404 });

export async function GET(request: Request) {
  if (!PERMITIDAS.GET.has(ruta(request))) return noExiste();
  return manejador.GET(request);
}

export async function POST(request: Request) {
  if (!PERMITIDAS.POST.has(ruta(request))) return noExiste();
  return manejador.POST(request);
}
