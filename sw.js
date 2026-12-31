// Blokkies plays without internet. Change VERSION with every update, so that the iPads fetch the new files.
const VERSION = 'blokkies-v3';
const FILES = ['./', 'index.html', 'manifest.webmanifest', 'vendor/three.min.js', 'vendor/fredoka.woff2', 'js/world.js', 'js/plans.js', 'js/shapes.js', 'js/sound.js', 'js/scene.js', 'js/game.js', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSION).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
// other games share this address, so only remove Blokkies' own old files
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('blokkies-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { if (e.request.method === 'GET' && new URL(e.request.url).origin === location.origin) e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request))); });
