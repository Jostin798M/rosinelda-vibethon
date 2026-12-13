import { ordenesEnPantalla } from "@/datos/preparacion";
import { db } from "@/db";
import { autorizarApi } from "@/lib/sesion";

/**
 * Lo que muestra la pantalla de preparación. Es una ruta GET (no una
 * Server Action) para poder consultarla cada 2 segundos sin hacer cola
 * detrás de otras acciones de la página.
 */
export async function GET() {
  const { error } = await autorizarApi("preparacion:ver");
  if (error) return error;
  return Response.json(await ordenesEnPantalla(db), {
    headers: { "Cache-Control": "no-store" },
  });
}
