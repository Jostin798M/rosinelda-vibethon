import { numerosDeLlamado } from "@/datos/preparacion";
import { db } from "@/db";

/**
 * Para la TV del local: solo números de orden, sin nombres ni productos,
 * así que no pide sesión.
 */
export async function GET() {
  return Response.json(await numerosDeLlamado(db), {
    headers: { "Cache-Control": "no-store" },
  });
}
