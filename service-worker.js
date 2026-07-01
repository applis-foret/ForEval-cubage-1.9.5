const CACHE = 'foreval-cubage-v1-9-5-trace';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './tarifs.js',
  './app.js',
  './trace.js',
  './config.js',
  './auth.js',
  './jszip.min.js',
  './modele-cubage-feuillus.xlsx',
  './modele-cubage-resineux.xlsx',
  './manifest.webmanifest',
  './icon-192.png',
  './icon-512.png',
  './logo-foreval-preview.png',
  './symbole-foreval-cubage.png'
];
self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting())
));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener('fetch', e => e.respondWith(
  caches.match(e.request).then(r => r || fetch(e.request))
));
