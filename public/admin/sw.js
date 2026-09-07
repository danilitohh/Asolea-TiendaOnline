// Admin requests remain network-only; private content and orders are never cached.
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", event => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", event => {
  if (event.request.mode !== "navigate") return;
  event.respondWith(fetch(event.request).catch(() => new Response(
    '<!doctype html><html lang="es"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Asolea Admin</title><body style="font:18px system-ui;padding:32px;background:#fff9f2;color:#063b4c"><h1>Sin conexión</h1><p>Conéctate a internet para editar la tienda y guardar tus cambios.</p><a href="/admin">Volver a intentar</a></body></html>',
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  )));
});
