// Keeps a copy of the game so it runs with no signal. Change the name when you ship an update.
const NAME = 'housecall-3';
const FILES = ['./', 'index.html', 'style.css', 'jersey-25.woff2', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png',
  'src/main.js', 'src/game.js', 'src/draw.js', 'src/sprites.js', 'src/teams.js', 'src/sound.js'];
addEventListener('install', (e) => e.waitUntil(caches.open(NAME).then((c) => c.addAll(FILES)).then(() => skipWaiting())));
addEventListener('activate', (e) => e.waitUntil(caches.keys().then((all) => Promise.all(all.filter((n) => n !== NAME).map((n) => caches.delete(n)))).then(() => clients.claim())));
addEventListener('fetch', (e) => { if (e.request.method === 'GET') e.respondWith(caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || fetch(e.request))); });
