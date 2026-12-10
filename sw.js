// Verbum service worker.
// The app always tries the network first and falls back to this cached copy when offline.
// Bump VERSION when you publish changes: open apps then show "Nuova versione · Aggiorna".
const VERSION = 'v9';
const CACHE = 'verbum-' + VERSION;
const FILES = [
  './', 'index.html', 'manifest.webmanifest', 'css/app.css',
  'js/app.js', 'js/store.js', 'js/grade.js', 'js/paste.js', 'js/sync.js', 'js/ui.js', 'js/quiz.js', 'js/study.js', 'js/exercises.js',
  'data/verbs.json', 'data/false-friends.json',
  'data/base-vocab.json',
  'icons/icon.svg', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-512.png',
  'assets/fonts/source-serif-4-latin.woff2', 'assets/fonts/source-serif-4-latin-ext.woff2',
  'assets/fonts/source-serif-4-italic-latin.woff2', 'assets/fonts/source-serif-4-italic-latin-ext.woff2',
  'assets/fonts/archivo-narrow-latin.woff2', 'assets/fonts/archivo-narrow-latin-ext.woff2',
];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
});

self.addEventListener('message', e => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('verbum-') || k.startsWith('vocabolario-')).filter(k => k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  const url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return; // GitHub calls go straight to the network
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
        return res;
      })
      .catch(async () => {
        const hit = await caches.match(req, { ignoreSearch: true });
        if (hit) return hit;
        if (req.mode === 'navigate') return caches.match('index.html');
        return new Response('', { status: 504, statusText: 'Offline' });
      })
  );
});
