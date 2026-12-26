/// <reference types="@sveltejs/kit" />
/// <reference lib="webworker" />
// L722 (SvelteKit 3): $service-worker was removed. Its build/files lists come from $app/manifest as { path } objects
// relative to the base path, and version from $app/env; asset() turns each into the same absolute URL as before
// ((paths.assets || base) + '/' + path). Not resolve(): that treats its input as a route ID ((group) and [param]
// segments), and a file name shaped like one would throw at worker start and leave the help card uncached.
import { immutable, assets } from '$app/manifest';
import { version } from '$app/env';
import { asset } from '$app/paths';
import { crisisLines } from '$lib/generated/crisis-lines';
import { offlineFallbackPage } from '$lib/offline-fallback';
import { palette } from '$lib/generated/tokens';
import savedFiles from 'virtual:saved-files';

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
// F16: Better Man's home, look-back, challenge list and tool list, kept on every phone at install, so having them says
// nothing about who opened what. F17: the inbox page too (his messages come through /api/*). F22: the four pages linked from the first screen, for everybody at install.
// F30: block, mute, unblock and report too: a man must be able to protect himself with no signal.
// F38: and Contact us, which holds nothing of his: what he writes with no signal waits in the encrypted store.
// F82 (N23): and the page for writing instead of calling: an SMS needs no data, so the page must not either.
// Never one Better Man tool's or challenge's page: that would say it.
const PRECACHED_PAGES = ['/access', '/tools', '/journal', '/goals', '/better-man', '/better-man/lookback', '/better-man/challenges', '/better-man/tools', '/messages', '/welcome/story', '/welcome/about', '/welcome/someone-else', '/welcome/under-18', '/safety/block', '/safety/mute', '/settings/blocked', '/settings/blocked/unblock', '/posts/report', '/settings/contact', '/settings/waiting', '/settings/phone-mode', '/settings/phone-mode/mix', '/settings/low-battery', '/majita/week/check-ins', '/settings/download-data', '/help/write'];
const KEPT_PAGE = /^\/(help\/write|access|tools|journal|goals|tools\/[a-z]{1,16}|messages|welcome\/(story|about|someone-else|under-18)|better-man(\/(lookback|challenges|tools))?|safety\/(block|mute)|settings\/(blocked(\/unblock)?|contact|waiting|low-battery|download-data|phone-mode(\/mix)?)|posts\/report|majita\/week\/check-ins)$/; // never /firesides: even an empty page kept would tell the next person on a shared phone (L414 review)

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
// Operator, 23 Dec 2026 ("Save only those pages"): of the built scripts and styles, only those of Home and the pages that
// work with no signal (config/saved-pages.v0.json). The rest are fetched when he opens the page, and the worker never keeps
// them: what is saved is the same on every phone, so it says nothing about what one man opened.
const saved = new Set(savedFiles.map((path) => asset(path)));
const build = immutable.map(({ path }) => asset(path)).filter((f) => saved.has(f) || !/\.(js|css)$/.test(f));
const files = assets.map(({ path }) => asset(path));
const shellAssets = [...build, ...files.filter((f) => !f.startsWith('/avatars/') && !f.startsWith('/look/') && f !== '/staff-alerts.js')];
const ART = 'mcsa-art-v1';

// F65: the phone's store of kept files can fail to answer at all (not "it is not here": nothing), and a wait on it with no
// limit left every page blank, /help included, with the connection working. So nothing below waits on it without a limit.
// A store that is only slow (a cheap phone, just started) is still listened to: with no signal its late answer is all he has.
const STORE_MS = 1000; // the store alone; then the network is asked as well, and the first good answer is used
const CARD_MS = 3000; // then this long for the card, from either, before the numbers this worker itself carries
const PAGE_STORE_MS = 5000; // a page he opens: this long for the kept one, asked for as soon as the network fails or is slow
const PAGE_SLOW_MS = 2000; // the network is slow: the kept page is looked for while he waits
/** What it gives, or undefined if it fails or takes longer than this. */
const within = <T>(p: Promise<T>, ms: number): Promise<T | undefined> => Promise.race([p.catch(() => undefined), new Promise<undefined>((r) => setTimeout(r, ms, undefined))]);
const kept = (key: RequestInfo, ms: number, options?: MultiCacheQueryOptions) => within(caches.match(key, options), ms);
/** The kept copy, or the network's from STORE_MS on: the first good one. Undefined when neither has given one `ms` later. */
async function keptOr(key: RequestInfo, ms: number, network: (signal: AbortSignal) => Promise<Response | undefined>): Promise<Response | undefined> {
  const store = kept(key, STORE_MS + ms);
  const quick = await within(store, STORE_MS);
  if (quick) return quick;
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms); // until it starts to arrive
  const good = (p: Promise<Response | undefined>) => p.then((r) => r?.ok ? r : Promise.reject(new Error('no good answer')));
  let arriving = false;
  const fetched = good(network(ctrl.signal)).then((r) => { arriving = true; return r; }).finally(() => clearTimeout(t));
  const late = good(store).then((r) => { if (!arriving) ctrl.abort(); return r; }); // the kept copy won: he does not pay for the download too
  return Promise.any([late, fetched]).catch(() => undefined);
}
/** Keep a copy for next time; the answer never waits for it. */
const keep = (name: string, key: RequestInfo, res: Response) => { const copy = res.clone(); return caches.open(name).then((c) => c.put(key, copy)).catch(() => {}); };
/** F239: a page of another release names files this phone does not have, and could not run. Only one whose every built file is ours is kept. */
const built = new Set(shellAssets.map((f) => f.slice(f.indexOf('/_app/immutable/') + 1)));
const keepPage = async (key: RequestInfo, res: Response) => {
  const copy = res.clone();
  if (((await res.clone().text()).match(/_app\/immutable\/[\w./-]+/g) ?? []).every((f) => built.has(f))) await (await caches.open(SHELL)).put(key, copy);
};
const fetchPage = async (path: string, signal?: AbortSignal) => {
  const res = await fetch(new Request(path, { signal }));
  if (!res.ok || res.redirected) throw new Error('not the page');
  await keepPage(path, res);
};
/** A picture from the network, kept for next time. */
const download = (request: Request) => async (signal: AbortSignal) => { const res = await fetch(request, { signal }); if (res.ok) void keep(ART, request, res); return res; };
const numbersPage = () => new Response(offlineFallbackPage(crisisLines), { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...PLAIN_HEADERS } }); // L359: the worker's own answers carry a policy too
/** The page cannot be drawn until these arrive or fail, so they get the shorter limit; the app's code may be slow on a slow line. */
const HOLDS_THE_PAGE = /(-boot\.js|\.css)$/;

/** F239: which of the app's own files are not on this phone. Looked at, never remembered: a browser may throw some away. */
const inShell = async () => new Set((await (await caches.open(SHELL)).keys()).map((r) => new URL(r.url).pathname));
const missing = async (from: string[]) => { const have = await inShell(); return from.filter((p) => !have.has(new URL(p, location.origin).pathname)); };
/**
 * F239: the app's own files, then the pages, on a phone with no older version of the app. One that fails or hangs costs only
 * itself; it is asked for again when he next opens a page (src/routes/+layout.svelte).
 */
let keeping: Promise<void> | undefined, pagesTried = false;
const keepAll = () => keeping ??= (async () => {
  const shell = await caches.open(SHELL), limit = () => AbortSignal.timeout(120_000);
  await Promise.allSettled((await missing(shellAssets)).map((p) => shell.add(new Request(p, { signal: limit() }))));
  if (pagesTried || (await missing(shellAssets)).length) return; // no pages yet: they would not work, and after a release they are the next version's
  pagesTried = true; // once each time the worker starts, so a page that always fails is not paid for again and again
  await Promise.allSettled((await missing([APP_URL, ...PRECACHED_PAGES])).map((p) => fetchPage(p, limit())));
})().catch(() => {}).finally(() => { keeping = undefined; });

self.addEventListener('message', (event) => {
  if (event.data === 'keep') event.waitUntil(keepAll());
  if (event.data === 'whole?') {
    const say = (what: boolean | 'here') => event.ports[0]?.postMessage(what);
    say('here');
    event.waitUntil(missing(shellAssets).then((m) => say(m.length === 0), () => say(false))); // it could not look: not known, so not whole
  }
});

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
      // F239: his first visit. Until the worker takes over, the card just saved does not open without signal, and there is no
      // older version to keep using, so the rest gets ten seconds and then carries on by itself. An update still waits for
      // every file: the version he has works.
      if (!self.registration.active) { await within(keepAll(), 10_000); await self.skipWaiting(); return; }
      const shell = await caches.open(SHELL);
      await shell.addAll(shellAssets);
      // best effort, AFTER the card is safe: a failure here must never fail the install the card depends on, and (F157) a
      // page that never answers must not hold it up: until the worker takes over, the card does not open without signal.
      // What is not in after five seconds carries on by itself, and is kept on the next open if it did not make it.
      await within((async () => {
        try { await fetchPage(APP_URL); } catch { /* kept on the next successful open instead */ }
        await Promise.allSettled(PRECACHED_PAGES.map((page) => fetchPage(page))); // in parallel
      })(), 5000);
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      // F65: every page waits for this step, so clearing out old copies gets two seconds; what is left goes with the next release
      await within((async () => {
        for (const key of await caches.keys()) {
          if (key !== SHELL && key !== HELP && key !== ART) await caches.delete(key);
        }
      })(), 2000);
      await within(self.clients.claim(), 1000); // L751: so does this; it carries on by itself if it is slow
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
        const refresh = fetch(event.request)
          .then((res) => {
            if (res.ok) void keep(HELP, HELP_URL, res);
            return res;
          })
          .catch(() => { beacon('help_fetch_failed'); return undefined; });
        // L164: never a proxy's error page in place of the numbers
        return (await keptOr(HELP_URL, CARD_MS, () => within(refresh, CARD_MS))) ?? numbersPage();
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
        // explicit timeout (CLAUDE.md §4); a photo is never worth a hang
        const res = await keptOr(event.request, 8000, download(event.request));
        if (res) return res;
        return new Response(null, { status: 504, headers: PLAIN_HEADERS });
      })()
    );
    return;
  }

  // Avatar art: cache-first on demand — a face is downloaded once, ever.
  if (url.pathname.startsWith('/avatars/')) {
    event.respondWith(
      (async () => {
        return (await keptOr(event.request, 8000, download(event.request))) ?? avatarPlaceholder();
      })()
    );
    return;
  }

  // Built assets: cache-first (immutable by version). Pages: network with timeout,
  // falling back to cache, falling back to the crisis card for navigations.
  if (shellAssets.includes(url.pathname)) {
    event.respondWith(
      (async () => {
        const res = await keptOr(url.pathname, HOLDS_THE_PAGE.test(url.pathname) ? 5000 : 20_000, (signal) => fetch(event.request, { signal }));
        return res ?? Response.error(); // a file that fails is told to the page, which then says so (src/app.html); one that hangs never is
      })()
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
        // no signal: this exact page if it was kept → the app page (opens on its first screen) → the crisis card
        // (asked for together, once: a store that does not answer costs him one wait, not three)
        let asked: Promise<Response | undefined>[] | undefined;
        // F239: the app is only partly on the phone: a kept page would open broken, so he gets the card. Asked, not guessed: no answer is not "no".
        const partly = () => within(missing(shellAssets).then((m) => m.length > 0), PAGE_STORE_MS);
        let part: Promise<boolean | undefined> | undefined;
        const look = () => { part ??= partly(); return asked ??= [kept(KEPT_PAGE.test(url.pathname) ? url.pathname : event.request, PAGE_STORE_MS), url.pathname === APP_URL ? kept(APP_URL, PAGE_STORE_MS, { cacheName: SHELL }) : Promise.resolve(undefined), kept(HELP_URL, PAGE_STORE_MS)]; };
        const slow = staff ? undefined : setTimeout(look, PAGE_SLOW_MS);
        try {
          const ctrl = new AbortController();
          const t = setTimeout(() => ctrl.abort(), staff ? 30_000 : 6000); // explicit timeout, always
          const res = await fetch(event.request, { signal: ctrl.signal });
          clearTimeout(t);
          // L164: a gateway, server or rate-limit page (a proxy's 502/530/429, or our own 5xx) is treated as no signal:
          // he gets the kept app or the card, never that page. Our own 4xx pages (a wrong address, sign in) still show.
          if (failedAnswer(res.status)) { answeredBadly = true; throw new Error('failed answer'); }
          // the app page (any ?screen=) and the few KEPT_PAGE pages are kept under their own address for the next open with
          // no signal; never a redirect or an error page, never any other route (staff and sign-in pages stay online-only)
          if ((url.pathname === APP_URL || (KEPT_PAGE.test(url.pathname) && !url.search)) && res.ok && !res.redirected && res.type === 'basic') {
            const key = url.pathname === APP_URL ? event.request : url.pathname; // a kept page has one entry; F30: never one opened with a ?query, whose HTML may name a man
            event.waitUntil(keepPage(key, res).catch(() => {}));
          }
          return res;
        } catch {
          if (staff) return new Response(answeredBadly ? STAFF_UNAVAILABLE : STAFF_OFFLINE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', ...PLAIN_HEADERS } });
          const [page, app, card] = look();
          return ((await part) ? undefined : (await page) ?? (await app)) ?? (await card) ?? numbersPage();
        } finally {
          clearTimeout(slow);
        }
      })()
    );
  }
});

// SG4: alerts to on-call staff who turned them on (/expert/alerts). Nobody else is ever subscribed. The line is fixed and
// content-free; the token only lets this phone say "shown" and "opened". Help never depends on any of this.
type StaffAlert = { t?: unknown; b?: unknown; k?: unknown };
const receipt = (t: unknown, what: 'shown' | 'opened') =>
  fetch('/api/alerts/receipt', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ t, what }), signal: AbortSignal.timeout(10_000) }).catch(() => {});
self.addEventListener('push', (event) => {
  let d: StaffAlert = {};
  try { d = (event.data?.json() as StaffAlert | null) ?? {}; } catch { /* unreadable: still show a line, as browsers require */ }
  const options = { body: typeof d.b === 'string' && d.b ? d.b.slice(0, 120) : 'You have something waiting in MCSA.', tag: d.k === 'reply' ? 'mcsa-staff-reply' : 'mcsa-staff-alert', renotify: true, requireInteraction: true, data: { t: d.t } };
  event.waitUntil(self.registration.showNotification('MCSA', options as NotificationOptions).then(() => receipt(d.t, 'shown')));
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(Promise.all([receipt((event.notification.data as StaffAlert | null)?.t, 'opened'), self.clients.openWindow('/signin/next')])); // his own desk, or sign-in
});
