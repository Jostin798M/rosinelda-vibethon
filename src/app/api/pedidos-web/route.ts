import { pedidosWebPendientes } from "@/datos/pedidos-web";
import { db } from "@/db";
import { autorizarApi } from "@/lib/sesion";

/**
 * Los pedidos del sitio que esperan en la caja. Ruta GET (no una Server
 * Action) para consultarla cada pocos segundos sin hacer cola.
 */
export async function GET() {
  const { error } = await autorizarApi("venta:crear");
  if (error) return error;
  return Response.json(
    { pedidos: await pedidosWebPendientes(db) },
    { headers: { "Cache-Control": "no-store" } },
  );
}
