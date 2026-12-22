'use strict';
const CACHE = 'sakina-shell-2ac172d3a7dd1fd5';
const APPROVED_PACKS = {"complex-hafs-1441-1600-lossless-v1": "a8f3946d840b78798fcf3200f417a2660da6a2b53834a8cc7fd0d3e458f25ac8"};
const FILES = ["assets/AssetManifest.bin", "assets/AssetManifest.bin.json", "assets/FontManifest.json", "assets/NOTICES", "assets/assets/data/cities.json", "assets/assets/data/quran/NOTICE.txt", "assets/assets/data/quran/approved-packs.json", "assets/assets/data/quran/index.json", "assets/assets/data/quran/mushaf-manifest.json", "assets/assets/data/quran/source/manifest.json", "assets/assets/data/quran/source/quran-data-1.0.xml", "assets/assets/data/quran/source/uthmani-1.1.txt", "assets/assets/data/tanzil-uthmani-1.1.txt", "assets/assets/fonts/NotoNaskhArabic.ttf", "assets/fonts/MaterialIcons-Regular.otf", "assets/packages/cupertino_icons/assets/CupertinoIcons.ttf", "assets/packages/flutter_local_notifications_web/web/notifications_service_worker.js", "assets/packages/material_ui/shaders/ink_sparkle.frag", "assets/packages/wakelock_plus/assets/no_sleep.js", "assets/shaders/ink_sparkle.frag", "assets/shaders/stretch_effect.frag", "canvaskit/canvaskit.js", "canvaskit/canvaskit.js.symbols", "canvaskit/canvaskit.wasm", "canvaskit/chromium/canvaskit.js", "canvaskit/chromium/canvaskit.js.symbols", "canvaskit/chromium/canvaskit.wasm", "canvaskit/skwasm.js", "canvaskit/skwasm.js.symbols", "canvaskit/skwasm.wasm", "canvaskit/skwasm_heavy.js", "canvaskit/skwasm_heavy.js.symbols", "canvaskit/skwasm_heavy.wasm", "canvaskit/webparagraph/canvaskit.js", "canvaskit/webparagraph/canvaskit.js.symbols", "canvaskit/webparagraph/canvaskit.wasm", "canvaskit/wimp.js", "canvaskit/wimp.js.symbols", "canvaskit/wimp.wasm", "favicon.png", "flutter.js", "flutter_bootstrap.js", "icons/Icon-192.png", "icons/Icon-512.png", "icons/Icon-maskable-192.png", "icons/Icon-maskable-512.png", "index.html", "main.dart.js", "manifest.json", "version.json", "flutter_bootstrap.js?v=17503231ea517500"];
self.addEventListener('install', event => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(FILES.map(path => new Request(path, {cache: 'reload'})))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    const previous = keys.filter(k => k.startsWith('sakina-') && !k.startsWith('sakina-quran-') && k !== CACHE);
    await Promise.all(previous.map(k => caches.delete(k)));
    await self.clients.claim();
    // Older loaders do not reliably reload new tabs after controller changes.
    // Navigate only after a complete replacement shell has installed.
    if (previous.length) {
      const windows = await self.clients.matchAll({type: 'window'});
      // Do not await navigation here: its fetch waits for activation to finish.
      windows.forEach(client => {
        client.navigate(client.url).catch(error => console.warn('Update navigation deferred:', error));
      });
    }
  })());
});
self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET' || new URL(event.request.url).origin !== self.location.origin) return;
  if (event.request.mode === 'navigate') {
    event.respondWith(fetch(event.request, {cache: 'no-store'}).catch(() => caches.match('index.html')));
    return;
  }
  event.respondWith((async () => {
    if (new URL(event.request.url).pathname.includes('/assets/assets/data/quran/pages/')) {
      // Installation requests must fetch the new version, not the old active pack.
      if (new URL(event.request.url).searchParams.has('quran-pack')) return fetch(event.request);
      const marker = new URL('__sakina_quran_pack__', self.registration.scope).href;
      for (const [version, expectedHash] of Object.entries(APPROVED_PACKS)) {
        const cache = await caches.open('sakina-quran-' + version);
        const manifest = await cache.match(marker);
        if (!manifest || (await cache.keys()).length !== 605) continue;
        const bytes = new TextEncoder().encode(await manifest.text());
        const digest = Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))).map(b => b.toString(16).padStart(2, '0')).join('');
        if (digest !== expectedHash) continue;
        const page = await cache.match(event.request);
        if (page) return page;
      }
      return fetch(event.request);
    }
    const hit = await (await caches.open(CACHE)).match(event.request);
    return hit || fetch(event.request);
  })());
});
