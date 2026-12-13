const CACHE_NAME = "nagrik-prahari-static-v2";
const STATIC_FILES = [
  "./style.css",
  "./manifest.webmanifest",
  "./assets/nagrik-prahari-app-icon.svg",
  "./assets/nagrik-prahari-192.png",
  "./assets/nagrik-prahari-512.png"
];

self.addEventListener("install", event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(STATIC_FILES))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith("nagrik-prahari-") && key !== CACHE_NAME)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", event => {
  const request = event.request;
  const url = new URL(request.url);

  if (request.method !== "GET" || url.origin !== self.location.origin) return;

  // All page navigations, including Admin Portal, always use the network.
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request).catch(() => new Response(
        "आप ऑफलाइन हैं। इंटरनेट कनेक्शन आने पर कृपया पेज दोबारा खोलें।",
        { status: 503, headers: { "Content-Type": "text/plain; charset=utf-8" } }
      ))
    );
    return;
  }

  // Only explicitly approved static files are cached.
  if (STATIC_FILES.some(path => new URL(path, self.location.href).pathname === url.pathname)) {
    event.respondWith(
      fetch(request).then(response => {
        if (response.ok) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(request, copy));
        }
        return response;
      }).catch(() => caches.match(request))
    );
  }
});