/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
// L909b (Kit 3): $service-worker was removed. build → immutable and files → assets (both $app/manifest, now { path }
// objects relative to the base path), version → $app/env. Paths are made absolute ('/…') so the url.pathname match below
// is unchanged; this app has no base path.
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
const abs = (p: string) => '/' + p.replace(/^\/+/, '');
const build = immutable.map((x) => abs(x.path));
const files = assets.map((x) => abs(x.path));
import { crisisLines } from '$lib/generated/crisis-lines';
import { offlineFallbackText } from '$lib/offline-fallback';
import { palette } from '$lib/generated/tokens';
import { settle, timedFetch, keepWithin, pool, fetchWhole, carryOver, planShellFetch, refreshCard, holdIfPossible, deadline, isHelpCard, safeMatch, freshFetch } from '$lib/sw-deadline';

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
// L414 (post-demo workstream 2/5: the support tools "survive going offline"): pages that, like the app page, hold no
// personal data (the same for everyone; his data comes through /api/*) and are kept for a cold open with no signal.
// /access and /tools are kept at install (best effort, after the card); a tool page after one visit. Never /firesides.
// Staff, sign-in and recovery pages are never kept (L164 and the operator's 10 Nov answer).
// L430-L431: /journal and /goals too. Their pages are the same for everyone; his entries and goals live only in the
// phone's encrypted store (src/lib/private-store.js).
const PRECACHED_PAGES = ['/access', '/tools', '/journal', '/goals'];
const KEPT_PAGE = /^\/(access|tools|journal|goals|tools\/[a-z]{1,16})$/; // never /firesides: even an empty page kept would tell the next person on a shared phone (L414 review)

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
const STAFF = /^\/(expert|moderate|review|verify|mfa|admin)(\/|$)/; // L351: the admin pages are staff work pages too
// ⟦COPY-UNREVIEWED⟧. Honest about what the worker knows (7 Nov "details" rules): it cannot know whether anything sent
// just before arrived, and a server that answered "busy" is not "no connection" (step 5 review, 9 Nov).
const staffPage = (title: string, line: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body><h1>${title}</h1><p>${line} Anything you sent just before this may not have arrived: check it when the page loads.</p><p><a href="">Try again</a></p><p><a href="/help">Help numbers</a></p></body></html>`;
// L359: the worker's own static answers (no script, no style, no image) carry the strictest policy and nosniff
const PLAIN_HEADERS = { 'content-security-policy': "default-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'", 'x-content-type-options': 'nosniff' };
const STAFF_OFFLINE = staffPage('No connection', 'This page could not be loaded: there is no connection.');
const STAFF_UNAVAILABLE = staffPage('Server not answering', 'The server is busy or down, so this page could not be loaded.');
/** L164: a gateway, server or rate-limit answer (a proxy's 502/530/429, or a 5xx) is no answer: treat it like no signal. */
const failedAnswer = (status: number) => status >= 500 || status === 429 || status === 408;

// R5: Best experience photographs (/look/) are never precached: Offline-ready and Battery saver never pay for them.
const shellAssets = [...build, ...files.filter((f) => !f.startsWith('/avatars/') && !f.startsWith('/look/'))];
const ART = 'mcsa-art-v1';

// L909l (operator floor 30 Nov: "ES2017: Chrome 55+", Firefox 52+, Safari 11.1+): the worker must RUN there, not only
// parse. Promise.allSettled (Chrome 76) and AbortController (Chrome 66, Firefox 57, Safari 12.1) are above that floor,
// so the worker uses neither directly. tests/unit/kit3-config.test.ts checks the built worker for APIs above the floor.
// L909q: the deadline helpers live in src/lib/sw-deadline.ts (unit-tested); one deadline covers headers, body and storing.
const INSTALL_TIMEOUT_MS = 20_000; // a shell file
const CARD_TIMEOUT_MS = 60_000; // the card itself: a slow but working /help must still install (re-gate 3)
const SHELL_PARALLEL = 4; // L909r
// L909t/L909ac: the shell step's overall budget. Worst case of the whole install: card 60 s + carry-over 20 s + shell 90 s
// (+ the last files' own 20 s) + app page 20 s + kept pages 20 s ≈ 230 s, inside Chrome's 5-minute limit on an event. Files not started are kept
// on first use (L909n).
const SHELL_BUDGET_MS = 90_000;
const CARRY_TIMEOUT_MS = 20_000; // L909ac: copying unchanged chunks from the old shell (local, normally well under a second)
const HELP_FETCH_TIMEOUT_MS = 8_000; // the /help route's own network attempt; on timeout the numbers answer from the worker
const keep = (cache: Cache, url: string, ms = INSTALL_TIMEOUT_MS) => keepWithin(cache, url, ms);
// L909ae: the crisis card is only kept, stored or shown when it IS the card (every tel: line of the generated list)
const TEL = crisisLines.map((l) => l.href).filter((h) => h.startsWith('tel:'));
const isCard = (res: Response) => isHelpCard(res, TEL);
/** the numbers, from the worker itself: the last resort on every crisis path */
const numbersAnswer = () => new Response(offlineFallbackText(crisisLines), { status: 503, headers: { 'content-type': 'text/plain; charset=utf-8', ...PLAIN_HEADERS } });

self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const help = await caches.open(HELP);
      try {
        await keepWithin(help, HELP_URL, CARD_TIMEOUT_MS, freshFetch, isCard); // L909af: never the HTTP-cached copy // the card MUST cache or install fails loudly; L909ae: and it must BE the card
      } catch (e) {
        beacon('sw_install_failed'); // …and the people running this must hear about it
        throw e;
      }
      const shell = await caches.open(SHELL);
      // L909j/L909m/L909r: AT MOST 4 AT A TIME (L909r; L909m started all ~130 at once), each failure or timeout tolerated. addAll() failed the WHOLE install when one built chunk could not be fetched, and a failed
      // install discards the worker together with the card it just kept. A missing asset is fetched and kept on demand.
      // L909w/L909aa: an update first copies the unchanged content-hashed chunks from the previous version's shell(s), so the
      // 90 s budget goes on files that are really new. NOT a promise of a full offline app: a NEW chunk the budget does not
      // reach is still missing until first use (L909n). Best effort: no storage error here can fail the install.
      let stillMissing = new Set(build);
      try {
        const oldShells = await Promise.all((await caches.keys()).filter((k) => k.startsWith('mcsa-shell-') && k !== SHELL).map((k) => caches.open(k)));
        // L909ac: the copy has its own 20 s deadline (counted: whole install ≈ card 60 + carry 20 + shell 90+20 + pages 40 ≈ 230 s)
        stillMissing = new Set(await deadline(() => carryOver(build, shell, oldShells), CARRY_TIMEOUT_MS));
      } catch { /* L909aa: no carry-over then; everything is fetched as on a first install */ }
      const toFetch = planShellFetch(shellAssets, build, stillMissing);
      await pool(toFetch, SHELL_PARALLEL, (a) => keep(shell, a), SHELL_BUDGET_MS); // L909r/L909t: 4 at a time, 90 s overall
      // best effort, AFTER the card is safe: a failure here must never fail the install the card depends on
      try { await keep(shell, APP_URL); } catch { /* kept on the next successful open instead */ }
      await settle(PRECACHED_PAGES.map((page) => keep(shell, page))); // in parallel; a failure is kept on the next open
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

  // L909d/L909f: Kit 3 checks /_app/version.json on every focus and every time the tab becomes visible (not configurable).
  // For a page this worker CONTROLS, the worker answers with its own build version and no data is used (CLAUDE.md §9).
  // A page it does not control (no service-worker support, the first visit, a private window) still makes that one small
  // request; Kit 3 gives no way to switch it off. Nothing in the app reads `updated`; a new deployment arrives through the
  // worker's own update. While a NEWER worker is installing or waiting, this one's version is stale: then the network
  // answers, as before the upgrade.
  if (url.pathname === '/_app/version.json' && !self.registration.installing && !self.registration.waiting) {
    event.respondWith(new Response(JSON.stringify({ version }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...PLAIN_HEADERS } }));
    return;
  }

  // Crisis card: cache-first, refresh in background. On ANY doubt, the cache answers.
  if (url.pathname === HELP_URL || url.pathname === `${HELP_URL}/`) {
    event.respondWith(
      (async () => {
        const cached = await safeMatch(() => caches.match(HELP_URL)); // L909ae: a storage error is a miss, never a network error
        // L909q/L909u: timed THROUGH THE BODY; with no kept card a hung or stalled network gives the numbers from the worker
        // after HELP_FETCH_TIMEOUT_MS (the card is under 50 KB, so reading it whole here costs nothing)
        // L909x: the 8 s limit is for ANSWERING him with no kept card; refreshing a kept card in the background gets the
        // card's own 60 s, or a slow link would abort every refresh and a corrected number would never arrive
        // L909ab: the refresh STORES the card before it resolves (so the held promise covers the write); a storage failure is
        // swallowed (the answer still goes out), a network failure is beaconed — never thrown.
        const refresh = refreshCard(
          // L909af: by URL (a Request built from a navigate request with an init threw in older Chrome), skipping the HTTP cache
          () => fetchWhole(HELP_URL, cached ? CARD_TIMEOUT_MS : HELP_FETCH_TIMEOUT_MS, freshFetch),
          async (res) => { await (await caches.open(HELP)).put(HELP_URL, res); },
          () => beacon('help_fetch_failed'),
          20_000,
          isCard
        );
        // L909ad: the save is held (guarded) on BOTH paths; the man's answer never waits on it
        holdIfPossible(event, refresh.stored);
        if (cached) return cached; // L909z: the kept card answers at once; the refresh runs on, held where the engine allows
        const fresh = await refresh.answer; // L909ae: only ever the real card (isCard) or undefined
        if (fresh) return fresh; // L164: never a proxy's error page in place of the numbers
        return numbersAnswer(); // L359: the worker's own answers carry a policy too
      })()
    );
    return;
  }

  // R5: Best experience photographs: cache-first on demand, kept after the first download, like avatar art. Only a page
  // in Best experience ever asks for one. No signal and not kept: an honest empty answer (the screen shows its plain
  // tone instead), never a stand-in picture.
  if (url.pathname.startsWith('/look/')) {
    event.respondWith(
      (async () => {
        const hit = await caches.match(event.request);
        if (hit) return hit;
        const res = await timedFetch(event.request, 8000).catch(() => null); // explicit timeout; a photo is never worth a hang
        if (res?.ok) {
          (await caches.open(ART)).put(event.request, res.clone()).catch(() => {});
          return res;
        }
        return new Response(null, { status: 504, headers: PLAIN_HEADERS });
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
    // L909n: a shell asset the install could not keep (failed or timed out, L909j/L909m) is kept the first time it is
    // fetched, so a partial install heals instead of staying incomplete until the next deployment. Timed (CLAUDE.md §4).
    event.respondWith(
      caches.match(url.pathname).then((hit) => hit ?? timedFetch(event.request, INSTALL_TIMEOUT_MS).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          holdIfPossible(event, caches.open(SHELL).then((c) => c.put(url.pathname, copy)).catch(() => undefined)); // L909ad: guarded
        }
        return res;
      }))
    );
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
        try {
          const res = await timedFetch(event.request, staff ? 30_000 : 6000); // explicit timeout, always
          // L164: a gateway, server or rate-limit page (a proxy's 502/530/429, or our own 5xx) is treated as no signal:
          // he gets the kept app or the card, never that page. Our own 4xx pages (a wrong address, sign in) still show.
          if (failedAnswer(res.status)) { answeredBadly = true; throw new Error('failed answer'); }
          // L909ag: an HTML page our server did not send (no X-MCSA-App marker: a host's 200 maintenance page) is no answer
          if ((res.headers.get('content-type') ?? '').startsWith('text/html') && res.headers.get('x-mcsa-app') !== '1') { answeredBadly = true; throw new Error('not our page'); }
          // the app page (any ?screen=) and the few KEPT_PAGE pages are kept under their own address for the next open with
          // no signal; never a redirect or an error page, never any other route (staff and sign-in pages stay online-only)
          if ((url.pathname === APP_URL || KEPT_PAGE.test(url.pathname)) && res.ok && !res.redirected && res.type === 'basic') {
            const copy = res.clone();
            const key = url.pathname === APP_URL ? event.request : url.pathname; // a kept page has one entry, whatever its ?query
            holdIfPossible(event, caches.open(SHELL).then((c) => c.put(key, copy)).catch(() => {})); // L909ad: guarded (Firefox 52)
          }
          return res;
        } catch {
          if (staff) return new Response(answeredBadly ? STAFF_UNAVAILABLE : STAFF_OFFLINE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...PLAIN_HEADERS } });
          // no signal: this exact page if it was kept → the app page (opens on its first screen) → the crisis card
          const cached = await safeMatch(() => caches.match(KEPT_PAGE.test(url.pathname) ? url.pathname : event.request));
          if (cached) return cached;
          if (url.pathname === APP_URL) {
            const app = await safeMatch(() => caches.match(APP_URL, { cacheName: SHELL }));
            if (app) return app;
          }
          return (await safeMatch(() => caches.match(HELP_URL))) ?? numbersAnswer(); // L909ae: the numbers, never a network error
        }
      })()
    );
  }
});
