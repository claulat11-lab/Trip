/* Semua berkas aplikasi disimpan saat pertama dibuka, supaya kontak darurat tetap bisa dilihat tanpa internet.
   Naikkan VERSI setiap kali ada berkas yang berubah. */
const VERSI = 'triphq-2';
const BERKAS = ['./', 'index.html', 'app.css', 'app.js', 'core.js', 'data.js', 'darurat.js', 'laporan.js', 'xlsx.js', 'rupa.js', 'cuaca.js', 'manifest.webmanifest', 'fonts/plus-jakarta-sans-latin-wght-normal.woff2', 'fonts/plus-jakarta-sans-latin-ext-wght-normal.woff2', 'ikon/heli-180.png', 'ikon/heli-192.png', 'ikon/heli-512.png', 'ikon/heli-bulat-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(VERSI).then(c => c.addAll(BERKAS.map(b => new Request(b, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('triphq-') && n !== VERSI).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => { const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.href.startsWith(self.registration.scope)) return; e.respondWith(caches.open(VERSI).then(c => c.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)))); });
