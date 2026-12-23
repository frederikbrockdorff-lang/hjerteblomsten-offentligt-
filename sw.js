// Gemmer appens filer, så den også åbner uden net.
const CACHE = 'hjerteblomsten-v5';
importScripts('data.js');                 // giver PRAISE, så stemmens lydfiler også gemmes
const FILES = ['./', 'index.html', 'style.css', 'app.js', 'data.js', 'icon.svg', 'icon-180.png',
  'fonts/GreatVibes.woff2', 'fonts/Lobster.woff2', 'fonts/Quicksand.woff2',
  ...Object.entries(PRAISE).flatMap(([k, l]) => l.map((_, i) => `lyd/${k}-${i}.mp3`))];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(
  caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  if (e.request.url.endsWith('.mp3')) return e.respondWith(sound(e.request));
  // Net først, så nye udgaver slår igennem; gemt kopi, hvis der ikke er net
  e.respondWith(fetch(e.request).then(r => {
    const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then(r => r || caches.match('index.html'))));
});

// iPhone beder om lyd i bidder (Range) og afviser et almindeligt svar, så bidden skæres ud af den gemte fil
async function sound(req) {
  const hit = await caches.match(req.url) || await fetch(req.url);
  const range = /bytes=(\d+)-(\d*)/.exec(req.headers.get('range') || '');
  if (!range || !hit.ok) return hit;
  const all = await hit.arrayBuffer(), from = +range[1], to = Math.min(range[2] ? +range[2] : Infinity, all.byteLength - 1);
  return new Response(all.slice(from, to + 1), { status: 206, headers: {
    'Content-Type': 'audio/mpeg', 'Content-Length': to - from + 1, 'Content-Range': `bytes ${from}-${to}/${all.byteLength}` } });
}
