"use client";

import { useEffect, useState } from "react";
import { desuscribirAvisosAccion, suscribirAvisosAccion } from "./acciones";

type Estado =
  | "cargando"
  | "sin-soporte"
  | "ios-instalar"
  | "bloqueado"
  | "apagado"
  | "encendido";

const CLAVE = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";

/** La clave pública VAPID va en base64url; el navegador la pide en bytes. */
function aBytes(base64: string) {
  const relleno = "=".repeat((4 - (base64.length % 4)) % 4);
  const b = atob((base64 + relleno).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(b, (c) => c.charCodeAt(0));
}

async function registro() {
  return navigator.serviceWorker.register("/sw.js", { scope: "/" });
}

/**
 * «Avisarme en este teléfono»: notificaciones del sistema aunque el panel
 * esté cerrado o el teléfono bloqueado. En iPhone solo funciona con la
 * app agregada a la pantalla de inicio (lo exige Apple).
 */
export function AvisosTelefono() {
  const [estado, setEstado] = useState<Estado>("cargando");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const instalada = matchMedia("(display-mode: standalone)").matches;
    if (
      !("serviceWorker" in navigator) ||
      !("PushManager" in window) ||
      !CLAVE
    ) {
      setEstado(ios && !instalada ? "ios-instalar" : "sin-soporte");
      return;
    }
    if (Notification.permission === "denied") return setEstado("bloqueado");
    registro()
      .then((r) => r.pushManager.getSubscription())
      .then((s) => setEstado(s ? "encendido" : "apagado"))
      .catch(() => setEstado("sin-soporte"));
  }, []);

  const encender = async () => {
    setOcupado(true);
    try {
      const permiso = await Notification.requestPermission();
      if (permiso !== "granted") {
        setEstado(permiso === "denied" ? "bloqueado" : "apagado");
        return;
      }
      const r = await registro();
      await navigator.serviceWorker.ready;
      const s =
        (await r.pushManager.getSubscription()) ??
        (await r.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: aBytes(CLAVE),
        }));
      const ok = await suscribirAvisosAccion(s.toJSON());
      setEstado(ok ? "encendido" : "apagado");
    } catch {
      setEstado("apagado");
    } finally {
      setOcupado(false);
    }
  };

  const apagar = async () => {
    setOcupado(true);
    try {
      const r = await registro();
      const s = await r.pushManager.getSubscription();
      if (s) {
        await desuscribirAvisosAccion(s.endpoint);
        await s.unsubscribe();
      }
      setEstado("apagado");
    } finally {
      setOcupado(false);
    }
  };

  if (estado === "cargando" || estado === "sin-soporte") return null;

  return (
    <div className="border-t border-chocolate/10 px-5 py-4 text-sm">
      {estado === "ios-instalar" ? (
        <p className="text-chocolate-600">
          Para recibir los avisos en este iPhone: toca Compartir y «Agregar a
          inicio», y abre el panel desde ese ícono.
        </p>
      ) : estado === "bloqueado" ? (
        <p className="text-chocolate-600">
          Los avisos están bloqueados en este navegador. Actívalos en los
          ajustes del sitio (el candado junto a la dirección).
        </p>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="text-chocolate-600">
            {estado === "encendido"
              ? "Este dispositivo recibe los avisos aunque el panel esté cerrado."
              : "Recibe los avisos en este dispositivo aunque el panel esté cerrado."}
          </p>
          <button
            type="button"
            disabled={ocupado}
            onClick={estado === "encendido" ? apagar : encender}
            className={`h-10 shrink-0 rounded-full px-4 font-semibold disabled:opacity-60 ${estado === "encendido" ? "text-chocolate-600 hover:bg-crema-300/60" : "bg-fucsia-700 text-white"}`}
          >
            {estado === "encendido" ? "Apagar" : "Activar"}
          </button>
        </div>
      )}
    </div>
  );
}
