/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
import { build, files, version } from '$service-worker';
import { crisisLines } from '$lib/generated/crisis-lines';
import { offlineFallbackPage, FALLBACK_STYLE, FALLBACK_CSP, type FallbackReason } from '$lib/offline-fallback';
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

/**
 * L164: staff pages (the expert's queue, moderation, review, verification, MFA) are work pages, not a man's way in.
 * They are never replaced by the help card; with no signal they say so plainly, with the numbers one tap away.
 */
const STAFF = /^\/(expert|moderate|review|verify|mfa)(\/|$)/;
// ⟦COPY-UNREVIEWED⟧. Honest about what the worker knows (7 Nov "details" rules): it cannot know whether anything sent
// just before arrived, and a server that answered "busy" is not "no connection" (step 5 review, 9 Nov).
// L328: its links are 48 dp tall (they were about 19 px), with the same hashed style as the last-resort page.
const staffPage = (title: string, line: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><style>${FALLBACK_STYLE}</style><body><main><h1>${title}</h1><p>${line} Anything you sent just before this may not have arrived: check it when the page loads.</p><p><a class="call" href="">Try again</a></p><p><a class="call" href="/help">Help numbers</a></p></main></body></html>`;
const STAFF_OFFLINE = staffPage('No connection', 'This page could not be loaded: there is no connection.');
const STAFF_UNAVAILABLE = staffPage('Server not answering', 'The server is busy or down, so this page could not be loaded.');
// L326 gate: a 30 s silence cannot tell a stalled server from a stalled connection: say only what the worker knows
const STAFF_NO_ANSWER = staffPage('No answer', 'This page did not load within 30 seconds: your connection or our server may be down.');
/** L164: a gateway, server or rate-limit answer (a proxy's 502/530/429, or a 5xx) is no answer: treat it like no signal. */
const failedAnswer = (status: number) => status >= 500 || status === 429 || status === 408;

const shellAssets = [...build, ...files.filter((f) => !f.startsWith('/avatars/'))];
const ART = 'mcsa-art-v1';

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const help = await caches.open(HELP);
      try {
        // the card MUST cache or install fails loudly. L326: 'reload' skips the browser's own cache, so a new worker never
        // stores a card the browser kept from before a correction (/help is kept by the browser for a day)
        await help.add(new Request(HELP_URL, { cache: 'reload' }));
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

/**
 * L326: the card as the WORKER hands it to the page is marked no-store. WebKit kept the worker's answer in its own
 * cache for the card's day-long lifetime and showed it again without asking the worker (measured 29 Nov: the old card
 * on every later open, no request made), so a corrected card never showed. The kept copy and the server's own headers
 * are untouched. On any failure the card goes out exactly as kept: nothing here may stand between him and the numbers.
 */
function notKeptByBrowser(card: Response): Response {
  try {
    const headers = new Headers(card.headers);
    headers.set('cache-control', 'no-store');
    return new Response(card.body, { status: card.status, statusText: card.statusText, headers });
  } catch {
    return card;
  }
}

self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);
  if (event.request.method !== 'GET' || url.origin !== location.origin) return;

  // Crisis card: cache-first, refresh in background. On ANY doubt, the cache answers.
  if (url.pathname === HELP_URL || url.pathname === `${HELP_URL}/`) {
    event.respondWith(
      (async () => {
        const cached = await caches.match(HELP_URL);
        // L326: the refresh asks the server itself ('no-store': never the browser's own day-long copy), so a corrected
        // card reaches the phone on his next open with signal. The worker sends the kept card's own ETag, so an
        // unchanged card costs an empty 304 in every browser (WebKit sent no validator of its own: the whole card
        // again on each open, measured 29 Nov); a 304 is not ok, so the kept card simply stays.
        const etag = cached?.headers.get('etag');
        let networkFailed = false; // L328: the fetch itself failed (no connection), as against an answer that was bad or late
        // L326 gate: every network call has an explicit limit (30 s), and the card goes out as soon as it arrives: storing it
        // is a separate best-effort step, so a full disk never throws away a card that did arrive
        const ctrl = new AbortController();
        const limit = setTimeout(() => ctrl.abort(), 30_000);
        // L326 gate 3: the limit covers the WHOLE card, body included (read here, inside the limit), and the copy for the
        // cache is taken at once, before anything reads the answer. A failed re-check is reported only when there was no
        // kept card to show (with one, he already has the numbers: no noise for staff)
        const refresh = fetch(new Request(HELP_URL, { cache: 'no-store', signal: ctrl.signal, headers: etag ? { 'If-None-Match': etag } : undefined }))
          .then(async (res) => {
            if (!res.ok) return res;
            const body = await res.arrayBuffer(); // aborted with the rest at 30 s
            const card = new Response(body, { status: res.status, statusText: res.statusText, headers: res.headers });
            const copy = card.clone(); // taken NOW: by the time the cache opens, the page may already be reading the card (L326 proof, 30 Nov)
            event.waitUntil(caches.open(HELP).then((c) => c.put(HELP_URL, copy)).catch(() => {}));
            return card;
          })
          .catch(() => { networkFailed = true; if (!cached) beacon('help_fetch_failed'); return undefined; })
          .finally(() => clearTimeout(limit));
        event.waitUntil(refresh.then(() => undefined)); // a late answer still refreshes the kept card
        if (cached) return notKeptByBrowser(cached);
        // L326: no kept card: wait at most 6 s (as a man's page does), then his numbers; never a blank load for minutes
        let late = false;
        const fresh = await Promise.race([refresh, new Promise<undefined>((r) => setTimeout(() => { late = true; r(undefined); }, 6000))]);
        if (fresh?.ok) return notKeptByBrowser(fresh); // L164: never a proxy's error page in place of the numbers
        // L328 + gate 3: say only what the worker knows: the fetch failed -> "no connection"; an error answer -> "not
        // answering"; nothing within 6 s -> "did not load in time" (a late answer still refreshes the kept card)
        const reason: FallbackReason = networkFailed ? 'offline' : fresh ? 'not_answering' : late ? 'no_answer' : 'not_answering';
        const fallback = offlineFallbackPage(crisisLines, reason);
        return new Response(fallback.html, {
          status: 503,
          headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': fallback.csp, 'cache-control': 'no-store' }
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
    // L164 (operator 9 Nov, "Fix (1) only"): a staff page is the expert's or moderator's work, not a man's way in. It waits
    // longer than a man's page, and with no signal it says so plainly, with the numbers one tap away — the help card never
    // replaces the expert's queue.
    const staff = STAFF.test(url.pathname);
    event.respondWith(
      (async () => {
        let answeredBadly = false;
        let timedOut = false; // L326: nothing within the limit: neither "no connection" nor "not answering" is known
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => { timedOut = true; ctrl.abort(); }, staff ? 30_000 : 6000); // explicit timeout, always
          const res = await fetch(event.request, { signal: ctrl.signal });
          clearTimeout(t);
          // L164: a gateway, server or rate-limit page (a proxy's 502/530/429, or our own 5xx) is treated as no signal:
          // he gets the kept app or the card, never that page. Our own 4xx pages (a wrong address, sign in) still show.
          if (failedAnswer(res.status)) { answeredBadly = true; throw new Error('failed answer'); }
          // the app page (any ?screen=) is kept under its own address for the next open with no signal;
          // never a redirect or an error page, never any other route (staff and sign-in pages stay online-only)
          if (url.pathname === APP_URL && res.ok && !res.redirected && res.type === 'basic') {
            const copy = res.clone();
            event.waitUntil(caches.open(SHELL).then((c) => c.put(event.request, copy)).catch(() => {}));
          }
          return res;
        } catch {
          if (staff) return new Response(answeredBadly ? STAFF_UNAVAILABLE : timedOut ? STAFF_NO_ANSWER : STAFF_OFFLINE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': FALLBACK_CSP } });
          // no signal: this exact page if it was kept → the app page (opens on its first screen) → the crisis card
          const cached = await caches.match(event.request);
          if (cached) return notKeptByBrowser(cached); // L326 gate: WebKit would keep the worker's answer otherwise
          if (url.pathname === APP_URL) {
            const app = await caches.match(APP_URL, { cacheName: SHELL });
            if (app) return notKeptByBrowser(app);
          }
          const card = await caches.match(HELP_URL);
          if (card) return notKeptByBrowser(card);
          // L323 gate: nothing kept at all: the worker's own tap-to-call page, never the browser's error page
          const fallback = offlineFallbackPage(crisisLines, answeredBadly ? 'not_answering' : timedOut ? 'no_answer' : 'offline');
          return new Response(fallback.html, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': fallback.csp, 'cache-control': 'no-store' } });
        }
      })()
    );
  }
});
