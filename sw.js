// Liquid Clock service worker — lets the clock open without a connection.
// Network first (so updates show up straight away when online), falling back
// to the saved copy when offline or when the network takes more than 3 seconds.
// Bump CACHE with each release so old copies are cleared.
// new-year.mp3, new-year-sand.mp3 and new-year-stars.mp3 aren't listed: each is kept when it's first fetched, by clocks with New Year sound on.
const CACHE = 'liquid-clock-1.42.0';
const ASSETS = [
    './',
    'manifest.json',
    'lib/gpu-io.min.js',
    'sand.js',
    'stars.js',
    'bubbles.js',
    'clocks.js',
    'pictures/liquid.jpg',
    'pictures/sand.jpg',
    'pictures/stars.jpg',
    'reminders.js',
    'count.js',
    'favicon.png',
    'icon-192.png',
    'icon-512.png',
    'apple-touch-icon.png',
    'maskable-512.png',
    'fonts/space-grotesk-latin-500-normal.woff2',
    'fonts/space-grotesk-latin-700-normal.woff2',
    'fonts/inter-latin-400-normal.woff2',
    'fonts/inter-latin-600-normal.woff2',
    'fonts/jetbrains-mono-latin-500-normal.woff2',
    'fonts/caveat-latin-600-normal.woff2',
    'fonts/OFL.txt',
];

self.addEventListener('install', (e) => {
    e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
    e.waitUntil(
        caches.keys()
            .then((keys) => Promise.all(keys.filter((k) => k.startsWith('liquid-clock-') && k !== CACHE).map((k) => caches.delete(k))))
            .then(() => self.clients.claim())
    );
});

self.addEventListener('fetch', (e) => {
    const req = e.request;
    if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
    // The install clips are only for before installing: never keep them offline
    if (new URL(req.url).pathname.includes('/clips/')) return;
    const isPage = req.mode === 'navigate';
    const key = isPage ? './' : req;

    e.respondWith((async () => {
        const cache = await caches.open(CACHE);
        const fromNet = fetch(req).then((res) => {
            // Only keep plain successful responses (never redirects)
            if (res.ok && !res.redirected && res.type === 'basic') cache.put(key, res.clone());
            return res;
        });
        const timeout = new Promise((resolve) => setTimeout(resolve, 3000));
        try {
            const res = await Promise.race([fromNet, timeout]);
            if (res) return res;
        } catch (err) { /* offline */ }
        const saved = await cache.match(key, { ignoreSearch: true });
        return saved || fromNet;
    })());
});

// ---- Nudges (1.26.0; reminders to Float) ----
// Float's push says only which reminder is due ({"reminder":3}). Its words are the ones reminders.js left on this phone.
// Every push must show a notification: Safari stops sending them to an app that doesn't.
const kept = async (key) => {
    try { const r = await (await caches.open('lc-reminders')).match(key); return r ? await r.json() : null; } catch (err) { return null; }
};

self.addEventListener('push', (e) => e.waitUntil((async () => {
    let id = null;
    try { id = e.data.json().reminder; } catch (err) { /* shown without its words */ }
    const list = await kept('list'), r = list && list.words && list.words[id];
    await self.registration.showNotification(r ? r.words : 'Liquid Clock', {
        body: r ? r.time : 'A nudge is due.',
        // One tag a day: sent twice, it shows once; tomorrow's still makes its sound
        tag: `lc-reminder-${id}-${new Date().toDateString()}`,
        icon: 'icon-192.png',
        badge: 'icon-192.png',
    });
    if (!list || !list.token) return;
    // Says this phone is still here, and where: after a flight, reminders follow its clock.
    try {
        const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        const res = await fetch('https://sync.bitscribbles.com/v1/reminders', {
            method: 'PUT', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${list.token}` },
            body: JSON.stringify({ zone }), credentials: 'omit', referrerPolicy: 'no-referrer',
        });
        if (res.ok) {
            const { next } = await res.json();
            await (await caches.open('lc-reminders')).put('next', new Response(JSON.stringify({ token: list.token, zone, next })));
        }
    } catch (err) { /* next time */ }
})()));

self.addEventListener('notificationclick', (e) => {
    e.notification.close();
    e.waitUntil((async () => {
        const open = (await self.clients.matchAll({ type: 'window', includeUncontrolled: true }))[0];
        return open ? open.focus() : self.clients.openWindow(self.registration.scope);
    })());
});
