/*
 * Service worker de Rosinelda: muestra los avisos que llegan por Web Push
 * aunque el panel esté cerrado, y al tocarlos abre el panel donde toca.
 */
self.addEventListener("push", (evento) => {
  let datos = {};
  try {
    datos = evento.data ? evento.data.json() : {};
  } catch {
    datos = { titulo: evento.data ? evento.data.text() : "Rosinelda" };
  }
  evento.waitUntil(
    self.registration.showNotification(datos.titulo || "Rosinelda", {
      body: datos.cuerpo || "",
      icon: "/icon",
      badge: "/icon",
      tag: datos.etiqueta,
      renotify: true,
      vibrate: [120, 60, 120],
      data: { url: datos.url || "/panel" },
    }),
  );
});

self.addEventListener("notificationclick", (evento) => {
  evento.notification.close();
  const url = new URL(
    evento.notification.data?.url || "/panel",
    self.location.origin,
  ).href;
  evento.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((ventanas) => {
        for (const v of ventanas) {
          if (v.url.startsWith(self.location.origin) && "focus" in v) {
            v.navigate(url);
            return v.focus();
          }
        }
        return self.clients.openWindow(url);
      }),
  );
});
