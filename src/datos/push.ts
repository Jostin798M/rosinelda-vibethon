import "server-only";
import { and, desc, eq, inArray, isNull } from "drizzle-orm";
import * as webpush from "web-push";
import type { DbOTx } from "@/db/conexion";
import { aviso, ROLES, suscripcionPush, usuario } from "@/db/esquema";
import { PERMISOS } from "@/lib/permisos";

/**
 * Avisos al teléfono (Web Push): llegan aunque el panel esté cerrado. Sin
 * las claves VAPID (por ejemplo, en una prueba) no se envía nada.
 */
function configurado() {
  const publica = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privada = process.env.VAPID_PRIVATE_KEY;
  if (!publica || !privada) return false;
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:avisos@rosinelda.ec",
    publica,
    privada,
  );
  return true;
}

export type DatosSuscripcion = {
  endpoint: string;
  keys: { p256dh: string; auth: string };
};

export async function guardarSuscripcion(
  db: DbOTx,
  usuarioId: string,
  s: DatosSuscripcion,
) {
  await db
    .insert(suscripcionPush)
    .values({
      usuarioId,
      endpoint: s.endpoint,
      p256dh: s.keys.p256dh,
      auth: s.keys.auth,
    })
    .onConflictDoUpdate({
      target: suscripcionPush.endpoint,
      set: { usuarioId, p256dh: s.keys.p256dh, auth: s.keys.auth },
    });
}

/** Solo quita la suscripción si es de quien la pide. */
export async function quitarSuscripcion(
  db: DbOTx,
  endpoint: string,
  usuarioId: string,
) {
  await db
    .delete(suscripcionPush)
    .where(
      and(
        eq(suscripcionPush.endpoint, endpoint),
        eq(suscripcionPush.usuarioId, usuarioId),
      ),
    );
}

/** Manda a cada dispositivo de quien puede ver avisos. */
async function enviarATodos(
  db: DbOTx,
  mensaje: { titulo: string; cuerpo: string; url: string; etiqueta: string },
) {
  if (!configurado()) return;
  const roles = ROLES.filter((r) =>
    (PERMISOS["avisos:ver"] as readonly string[]).includes(r),
  );
  const destinos = await db
    .select({
      endpoint: suscripcionPush.endpoint,
      p256dh: suscripcionPush.p256dh,
      auth: suscripcionPush.auth,
    })
    .from(suscripcionPush)
    .innerJoin(usuario, eq(usuario.id, suscripcionPush.usuarioId))
    .where(and(inArray(usuario.role, roles), isNull(usuario.eliminadoEn)));
  const carga = JSON.stringify(mensaje);
  await Promise.all(
    destinos.map(async (d) => {
      try {
        await webpush.sendNotification(
          { endpoint: d.endpoint, keys: { p256dh: d.p256dh, auth: d.auth } },
          carga,
          { TTL: 60 * 60 * 12, urgency: "high" },
        );
      } catch (e) {
        // 404/410: ese navegador ya no existe o quitó el permiso.
        const estado = (e as { statusCode?: number }).statusCode;
        if (estado === 404 || estado === 410)
          await db
            .delete(suscripcionPush)
            .where(eq(suscripcionPush.endpoint, d.endpoint));
      }
    }),
  );
}

/** Envía el aviso pendiente más reciente que cumpla la condición. */
export async function enviarAvisoPush(
  db: DbOTx,
  donde: { turnoId?: number; productoId?: number },
) {
  const [a] = await db
    .select({
      id: aviso.id,
      titulo: aviso.titulo,
      detalle: aviso.detalle,
      enlace: aviso.enlace,
    })
    .from(aviso)
    .where(
      and(
        isNull(aviso.vistoEn),
        donde.turnoId !== undefined
          ? eq(aviso.turnoId, donde.turnoId)
          : undefined,
        donde.productoId !== undefined
          ? eq(aviso.productoId, donde.productoId)
          : undefined,
      ),
    )
    .orderBy(desc(aviso.creadoEn))
    .limit(1);
  if (!a) return;
  await enviarATodos(db, {
    titulo: a.titulo,
    cuerpo: a.detalle?.replace(/ Falta: .*$/, "") ?? "",
    url: a.enlace ?? "/panel",
    etiqueta: `aviso-${a.id}`,
  });
}
