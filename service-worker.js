const CACHE_NAME = "transactions-app-cache-v1";
const urlsToCache = [
  "/",
  "/index.html",
  "/style.css",
  "/app.js",
  "/app-icon.png", // Ajout de l'icône
  "/manifest.json", // Ajout du manifeste
];

// Événement d'installation : met en cache les fichiers nécessaires
self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log("Cache ouvert");
      return cache.addAll(urlsToCache);
    })
  );
});

// Événement de récupération : sert les fichiers depuis le cache si possible
self.addEventListener("fetch", (event) => {
  event.respondWith(
    caches.match(event.request).then((response) => {
      // Retourne le fichier du cache si trouvé
      if (response) {
        return response;
      }
      // Sinon, va chercher le fichier sur le réseau
      return fetch(event.request);
    })
  );
});

// Événement d'activation : supprime les anciens caches
self.addEventListener("activate", (event) => {
  const cacheWhitelist = [CACHE_NAME];
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheWhitelist.indexOf(cacheName) === -1) {
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
});
