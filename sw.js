// Levert de app-schil uit de cache en het spel uit de lokale opslag (OPFS).
const VERSION = 'bk-shell-3'; // Verhoog dit bij elke wijziging aan de schil.
const SHELL = ['./', 'app.css', 'app.js', 'zip.js', 'i18n.js', 'controls.js', 'boost.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
const BASE = new URL('./', self.location.href);
const GAME = new URL('game/', BASE).href;
const TYPES = { html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json', wasm: 'application/wasm' };

self.addEventListener('install', event => event.waitUntil((async () => {
  const cache = await caches.open(VERSION);
  await cache.addAll(SHELL.map(path => new Request(new URL(path, BASE), { cache: 'reload' })));
  await self.skipWaiting();
})()));
self.addEventListener('activate', event => event.waitUntil((async () => {
  for (const name of await caches.keys()) if (name.startsWith('bk-shell-') && name !== VERSION) await caches.delete(name);
  await self.clients.claim();
})()));

async function gameFile(path) {
  const parts = decodeURIComponent(path || 'index.html').split('/');
  let dir = await (await navigator.storage.getDirectory()).getDirectoryHandle('game');
  for (const part of parts.slice(0, -1)) dir = await dir.getDirectoryHandle(part);
  return (await dir.getFileHandle(parts.at(-1))).getFile();
}

async function game(request, url) {
  const path = url.pathname.slice(new URL(GAME).pathname.length);
  let file;
  try { file = await gameFile(path); } catch {
    if (request.mode === 'navigate') return Response.redirect(BASE.href);
    return new Response(null, { status: 404 });
  }
  const headers = {
    'Content-Type': TYPES[/\.(\w+)$/.exec(path || 'index.html')?.[1]] ?? 'application/octet-stream',
    'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store',
    // Bewust niet de sha256 uit de naam: dan bewaart de speler geen tweede kopie in CacheStorage.
    ETag: '"local"',
  };
  if (request.mode === 'navigate') {
    const html = (await file.text()).replace(/<head>/i, '<head><script src="../controls.js"></script><script src="../boost.js"></script><link rel="manifest" href="../manifest.webmanifest">');
    return new Response(html, { headers });
  }
  const range = /^bytes=(\d+)-(\d*)$/.exec(request.headers.get('Range') ?? '');
  if (!range) return new Response(file, { headers: { ...headers, 'Content-Length': file.size } });
  const start = Number(range[1]);
  const end = Math.min(range[2] ? Number(range[2]) : Infinity, file.size - 1);
  if (start > end) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${file.size}` } });
  return new Response(file.slice(start, end + 1), { status: 206, headers: {
    ...headers, 'Content-Length': end - start + 1, 'Content-Range': `bytes ${start}-${end}/${file.size}`,
  } });
}

self.addEventListener('fetch', event => {
  const { request } = event;
  const url = new URL(request.url);
  if (request.method !== 'GET' || !url.href.startsWith(BASE.href)) return;
  if (url.href.startsWith(GAME)) event.respondWith(game(request, url));
  else event.respondWith(caches.open(VERSION).then(cache => cache.match(request, { ignoreSearch: true })).then(hit => hit ?? fetch(request)));
});
