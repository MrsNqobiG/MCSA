/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
import { build, files, version } from '$service-worker';
import { crisisLines } from '$lib/generated/crisis-lines';
import { offlineFallbackText } from '$lib/offline-fallback';
import { palette } from '$lib/generated/tokens';

declare const self: ServiceWorkerGlobalScope;

/**
 * Cache-first crisis card, cached app shell (CLAUDE.md §2, Gate 0.5).
 * /help is precached at install and ALWAYS served cache-first — never trust
 * navigator.onLine, never let a network error stand between a man and the numbers.
 */
const SHELL = `mcsa-shell-${version}`;
const HELP = 'mcsa-help-v1'; // stable across releases; refreshed in the background
const HELP_URL = '/help';
// 17 Oct (operator: "the app should be fully operational offline"): the app page itself is kept too, so a
// cold open with no signal opens the APP. It holds no personal data — the page is the same for everyone
// (+page.server.ts reads only ?screen= and the rally config); his data arrives later through /api/*.
const APP_URL = '/';

// Avatar art (~6.5 MB) is NEVER pre-downloaded — prepaid data. It is cached on demand below.
/**
 * L126 (P4-X4; Q11: "simple placeholder art … when a picture isn't saved. No extra data"): a face that is not
 * saved and cannot be fetched is answered with a plain circle in a palette tone, made here (no file, no data),
 * instead of a broken image. Never cached, so the real face still arrives once there is signal.
 */
function avatarPlaceholder(): Response {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="31" fill="${palette.WASH}" stroke="${palette.TINT}" stroke-width="2"/></svg>`;
  return new Response(svg, { status: 200, headers: { 'content-type': 'image/svg+xml', 'cache-control': 'no-store' } });
}

/** Content-free net-health beacon (Block M): event name + coarse device class. Never awaited. */
function beacon(event: 'sw_install_failed' | 'help_fetch_failed') {
  const ua = self.navigator.userAgent;
  const deviceClass = /Android/i.test(ua) ? 'android' : /iPhone|iPad|iPod/i.test(ua) ? 'ios' : /Windows|Macintosh|Linux/i.test(ua) ? 'desktop' : 'other';
  fetch('/api/telemetry/net', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event, deviceClass }), keepalive: true }).catch(() => {});
}

const shellAssets = [...build, ...files.filter((f) => !f.startsWith('/avatars/'))];
const ART = 'mcsa-art-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const help = await caches.open(HELP);
      try {
        await help.add(HELP_URL); // the card MUST cache or install fails loudly
      } catch (e) {
        beacon('sw_install_failed'); // …and the people running this must hear about it
        throw e;
      }
      const shell = await caches.open(SHELL);
      await shell.addAll(shellAssets);
      // best effort, AFTER the card is safe: a failure here must never fail the install the card depends on
      try { await shell.add(APP_URL); } catch { /* kept on the next successful open instead */ }
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      for (const key of await caches.keys()) {
        if (key !== SHELL && key !== HELP && key !== ART) await caches.delete(key);
      }
      await self.clients.claim();
    })()
  );
});

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;

  // Crisis card: cache-first, refresh in background. On ANY doubt, the cache answers.
  if (url.pathname === HELP_URL || url.pathname === `${HELP_URL}/`) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(HELP_URL);
        const refresh = fetch(event.request)
          .then(async (res) => {
            if (res.ok) (await caches.open(HELP)).put(HELP_URL, res.clone());
            return res;
          })
          .catch(() => { beacon('help_fetch_failed'); return undefined; });
        if (cached) {
          void refresh;
          return cached;
        }
        const fresh = await refresh;
        if (fresh) return fresh;
        return new Response(offlineFallbackText(crisisLines), {
          status: 503,
          headers: { 'content-type': 'text/plain; charset=utf-8' }
        });
      })()
    );
    return;
  }

  // Avatar art: cache-first on demand — a face is downloaded once, ever.
  if (url.pathname.startsWith('/avatars/')) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(event.request);
        if (hit) return hit;
        const res = await fetch(event.request).catch(() => null);
        if (res?.ok) {
          (await caches.open(ART)).put(event.request, res.clone());
          return res;
        }
        return avatarPlaceholder();
      })()
    );
    return;
  }

  // Built assets: cache-first (immutable by version). Pages: network with timeout,
  // falling back to cache, falling back to the crisis card for navigations.
  if (shellAssets.includes(url.pathname)) {
    event.respondWith(caches.match(url.pathname).then((r) => r ?? fetch(event.request)));
    return;
  }
  if (event.request.mode === 'navigate') {
    event.respondWith(
      (async () => {
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), 6000); // explicit timeout, always
          const res = await fetch(event.request, { signal: ctrl.signal });
          clearTimeout(t);
          // the app page (any ?screen=) is kept under its own address for the next open with no signal;
          // never a redirect or an error page, never any other route (staff and sign-in pages stay online-only)
          if (url.pathname === APP_URL && res.ok && !res.redirected && res.type === 'basic') {
            const copy = res.clone();
            event.waitUntil(caches.open(SHELL).then((c) => c.put(event.request, copy)).catch(() => {}));
          }
          return res;
        } catch {
          // no signal: this exact page if it was kept → the app page (opens on its first screen) → the crisis card
          const cached = await caches.match(event.request);
          if (cached) return cached;
          if (url.pathname === APP_URL) {
            const app = await caches.match(APP_URL, { cacheName: SHELL });
            if (app) return app;
          }
          return (await caches.match(HELP_URL)) ?? Response.error();
        }
      })()
    );
  }
});
