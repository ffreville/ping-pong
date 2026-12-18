// Service worker : le site reste utilisable sans réseau (gymnase, sous-sol…).
// Pages : réseau d'abord, copie en cache sinon. Fichiers (JS, CSS, images) : cache d'abord, mise à jour en arrière-plan.
const CACHE = 'pingpong-v2';
const BASE = new URL(self.registration.scope).pathname;
const PRECACHE = ['', 'outils/', 'outils/score/', 'outils/minuteur/', 'seance/', 'exercices/', 'services/', 'remises/', 'carnet/', 'favoris/', 'programmes/', 'regles/', 'tactique/', 'echauffement/', 'outils/quiz/', 'outils/tournoi/', 'recherche/', 'recherche.json'].map(
  (p) => BASE + p,
);

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((c) => Promise.allSettled(PRECACHE.map((u) => c.add(u))))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  const u = new URL(req.url);
  if (req.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE).then((c) => c.put(req, copy));
          return res;
        })
        .catch(async () => (await caches.match(req, { ignoreSearch: true })) ?? (await caches.match(BASE)) ?? Response.error()),
    );
    return;
  }

  event.respondWith(
    caches.match(req).then((cached) => {
      const network = fetch(req)
        .then((res) => {
          if (res.ok) {
            const copy = res.clone();
            caches.open(CACHE).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached ?? Response.error());
      return cached ?? network;
    }),
  );
});
