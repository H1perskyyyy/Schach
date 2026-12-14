// Offline support: cache everything on install, serve cache-first.
const VERSION = "schach-v2";
const ASSETS = [
  "./", "index.html", "style.css", "app.js", "board.js", "engine.js", "lib/chess.js",
  "core.js", "speech.js", "voice.js", "bots.js", "game.js", "analysis.js", "puzzle.js", "openings.js", "openings-data.js", "trainers.js",
  "engine/stockfish-19-lite-single.js", "engine/stockfish-19-lite-single.wasm",
  "puzzles.json", "manifest.webmanifest",
  "icons/icon-192.png", "icons/icon-512.png", "icons/apple-touch-icon.png",
  ...["wK","wQ","wR","wB","wN","wP","bK","bQ","bR","bB","bN","bP"].map((p) => `pieces/${p}.svg`),
];
self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
// Stale-while-revalidate: answer from cache instantly, refresh the cache in the background
// so updates (e.g. new puzzles) arrive on the next start.
self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET" || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(async (c) => {
    const hit = await c.match(e.request, { ignoreSearch: true });
    const net = fetch(e.request).then((res) => { if (res.ok) c.put(e.request, res.clone()); return res; });
    if (hit) { e.waitUntil(net.catch(() => {})); return hit; }
    return net;
  }));
});
