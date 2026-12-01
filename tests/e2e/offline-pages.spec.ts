import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { goTrulyOffline } from './offline';

/**
 * L414 (post-demo workstream 5; support tools "survive going offline"): the accessibility settings and the calm tools
 * open with no signal. /access and /tools are kept when the app is installed (no visit needed); a tool page after one
 * visit with signal. The Firesides page is never kept. A staff page is still never kept; /help is unchanged.
 */
test.use({ serviceWorkers: 'allow' });

async function installWorker(context: BrowserContext): Promise<Page | null> {
  const page = await context.newPage();
  await page.goto('/');
  const ready = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; }
  });
  if (!ready) return null;
  await page.reload();
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
  return page;
}

async function coldOpen(page: Page, url: string): Promise<boolean> {
  await page.evaluate((u) => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = u; }, 0); }, url);
  for (let i = 0; i < 30; i++) {
    await page.waitForTimeout(300);
    if (await page.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false)) return true;
  }
  return false;
}

const inShell = (page: Page, path: string) => page.evaluate(async (p) => {
  for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-') && (await (await caches.open(k)).match(p))) return true;
  return false;
}, path);

test('with no signal: /access and /tools open with no earlier visit (kept at install)', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  // kept by the install itself: no visit to either page has happened in this context
  await expect.poll(() => inShell(page!, '/access')).toBe(true);
  await expect.poll(() => inShell(page!, '/tools')).toBe(true);
  expect(await inShell(page!, '/tools/box'), 'a tool page is not kept until it is visited').toBe(false);
  await goTrulyOffline(context, page!, browserName);
  const opened = await coldOpen(page!, '/access');
  if (!opened) expect(browserName).toBe('webkit');
  test.skip(!opened, 'WebKit completes no offline navigation under the test tool: NOT PROVEN on WebKit');
  await expect(page!.getByRole('heading', { name: 'Accessibility and read-aloud' })).toBeVisible();
  expect(await coldOpen(page!, '/tools')).toBe(true);
  await expect(page!.getByRole('heading', { name: 'Tools', exact: true })).toBeVisible();
});

test('with no signal: a tool page opens after one visit, and the tool works', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await page!.goto('/tools/sigh'); // one visit with signal
  await expect.poll(() => inShell(page!, '/tools/sigh')).toBe(true);
  await page!.goto('/');
  await goTrulyOffline(context, page!, browserName);
  const opened = await coldOpen(page!, '/tools/sigh');
  test.skip(!opened, 'WebKit: NOT PROVEN');
  await expect(page!.getByRole('heading', { name: 'Cyclic sighing' })).toBeVisible();
  await page!.getByRole('button', { name: '1 minute' }).click();
  await expect(page!.getByText('Breathe in', { exact: true })).toBeVisible();
  await expect(page!.getByRole('button', { name: 'Stop' })).toBeVisible();
});

test('the Firesides page is never kept on the phone (a shared phone must not show he opened it)', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await page!.goto('/firesides');
  await page!.waitForLoadState('networkidle');
  expect(await inShell(page!, '/firesides')).toBe(false);
  await page!.goto('/');
  await goTrulyOffline(context, page!, browserName);
  const opened = await coldOpen(page!, '/firesides');
  test.skip(!opened, 'WebKit: NOT PROVEN');
  // with no signal it is the help card, never a Fireside
  await expect(page!.locator('a[href^="tel:"]').first()).toBeVisible();
  expect(await page!.locator('body').innerText()).not.toMatch(/Firesides|LGBTQ|Deaf|blind|wheelchair/i);
});

test('with no signal: a staff page is still never kept, and /help still answers', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
  await goTrulyOffline(context, page!, browserName);
  const opened = await coldOpen(page!, '/review');
  if (!opened) expect(browserName).toBe('webkit');
  test.skip(!opened, 'WebKit: NOT PROVEN');
  await expect(page!.getByRole('heading', { name: 'No connection' })).toBeVisible();
  expect(await coldOpen(page!, '/help')).toBe(true);
  await expect(page!.locator('a[href^="tel:"]').first()).toBeVisible();
});

// L909c/L909d (L909b gates): Kit 3's $app/manifest paths are RELATIVE; the worker makes them absolute. Without that, the
// /avatars/ and /look/ filters match nothing (~6.5 MB of art pre-downloaded on prepaid data, CLAUDE.md §9), and the
// cache-first match on url.pathname never hits, so built JS/CSS goes to the network. Cache keys are always absolute
// (Cache.addAll resolves against the worker URL), so the second leg proves the MATCH offline, not the key shape.
test('install keeps no avatar art or photographs, and with no signal the worker serves the built app it kept', async ({ context, browserName }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the install leg DID NOT RUN');
  const shell = await page!.evaluate(async () => {
    const out: { name: string; paths: string[] }[] = [];
    for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-')) out.push({ name: k, paths: (await (await caches.open(k)).keys()).map((r) => new URL(r.url).pathname) });
    return out;
  });
  const paths = shell.flatMap((x) => x.paths);
  expect(paths.filter((p) => p.startsWith('/avatars/') || p.startsWith('/look/')), 'art and photographs are never pre-downloaded').toEqual([]);
  // Kit 3: $app/manifest immutable is EMPTY under the dev server. No skip (operator, 30 Nov): run this file on the
  // production build — CI does; locally `npm run build && npm run e2e:offline` (E2E_PREVIEW=1).
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run offline-pages.spec.ts on the production build: npm run build && npm run e2e:offline').toBe(true);
  // the shell cache is named for the real build version ($app/env in the worker)
  const built = await (await page!.request.get('/_app/version.json')).json().catch(() => null);
  expect(shell.map((x) => x.name), 'the shell cache carries the build version').toContain(`mcsa-shell-${built?.version}`);
  // one built script this page actually loaded, then: no signal, and the worker must answer it (cache-first match)
  const asset = await page!.evaluate(() => performance.getEntriesByType('resource').map((e) => new URL(e.name).pathname).find((p) => p.startsWith('/_app/immutable/') && p.endsWith('.js')));
  expect(asset, 'the page loaded a built script').toBeTruthy();
  await goTrulyOffline(context, page!, browserName);
  const status = await page!.evaluate(async (a) => { try { return (await fetch(a, { cache: 'no-store' })).status; } catch { return 0; } }, asset!);
  expect(status, `with no signal the worker serves ${asset} from the shell cache`).toBe(200);
});

// L909e (crisis path): registration must not depend on the app bundle. Block every built chunk on the first open (a
// failed or very slow chunk on a cheap phone) and the worker must still register and keep the help card.
test('the crisis-card worker registers even when the app bundle never loads', async ({ context }) => {
  const page = await context.newPage();
  let aborted = 0;
  await page.route('**/_app/immutable/**', (r) => { aborted++; return r.abort(); });
  await page.goto('/');
  expect(aborted, 'the app bundle really was blocked (not vacuous)').toBeGreaterThan(0);
  const kept = await page.evaluate(async () => {
    if (!('serviceWorker' in navigator)) return 'no-sw';
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 10000))]); } catch { return 'not-ready'; }
    for (let i = 0; i < 40; i++) {
      for (const k of await caches.keys()) if (k.startsWith('mcsa-help') && (await (await caches.open(k)).match('/help'))) return 'kept';
      await new Promise((r) => setTimeout(r, 250));
    }
    return 'not-kept';
  });
  test.skip(kept === 'no-sw', 'NO SERVICE WORKER in this browser: the leg DID NOT RUN');
  expect(kept).toBe('kept');
});

// L909f (crisis path): on a page the worker controls, Kit 3's focus/visibility version check uses no data
test('a controlled page answers /_app/version.json from the worker, with its policy headers', async ({ context }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the leg DID NOT RUN');
  // the server's own /_app/version.json (static, no hook) carries no policy: the header proves the worker answered
  const res = await page!.evaluate(async () => { const r = await fetch('/_app/version.json'); return { csp: r.headers.get('content-security-policy'), body: await r.json() }; });
  expect(res.body.version).toBeTruthy();
  expect(res.csp).toContain("default-src 'none'");
});

// L909i (crisis path): a built chunk that never finishes (a stalled connection) must not hold back registration
test('the crisis-card worker registers while an app chunk hangs forever', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  let hung = 0;
  await page.route('**/_app/immutable/**/*.css', (r) => { if (hung++ === 0) return new Promise(() => {}); return r.continue(); });
  await page.goto('/', { waitUntil: 'commit' });
  const kept = await page.evaluate(async () => {
    for (let i = 0; i < 60; i++) {
      for (const k of await caches.keys()) if (k.startsWith('mcsa-help') && (await (await caches.open(k)).match('/help'))) return 'kept';
      await new Promise((r) => setTimeout(r, 250));
    }
    return 'not-kept';
  });
  expect(hung, 'a chunk really hung').toBeGreaterThan(0);
  expect(kept).toBe('kept');
});

// L909i (crisis path): on the production build the registration that succeeds is the CLASSIC one, never the module retry
test('production: the worker is registered as a classic script', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  const page = await context.newPage();
  await page.addInitScript(() => {
    const orig = navigator.serviceWorker.register.bind(navigator.serviceWorker);
    (window as unknown as { __reg: unknown[] }).__reg = [];
    navigator.serviceWorker.register = (url: string | URL, opts?: RegistrationOptions) => orig(url, opts).then((r) => { (window as unknown as { __reg: unknown[] }).__reg.push(opts ?? null); return r; });
  });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __reg: unknown[] }).__reg.length)).toBeGreaterThan(0);
  expect(await page.evaluate(() => (window as unknown as { __reg: unknown[] }).__reg[0])).toBeNull();
});

// L909j (crisis path): one built chunk failing during the worker's install must not fail the install (which would throw
// away the help card it had just kept)
test('a built chunk that fails during install does not lose the crisis card', async ({ context }) => {
  expect(Boolean(process.env.CI || process.env.E2E_PREVIEW), 'run on the production build').toBe(true);
  let failed = 0;
  await context.route('**/_app/immutable/**', (r) => {
    if (r.request().serviceWorker() && failed === 0) { failed++; return r.abort(); }
    return r.continue();
  });
  const page = await context.newPage();
  await page.goto('/');
  const state = await page.evaluate(async () => {
    try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 15000))]); } catch { return 'not-ready'; }
    for (const k of await caches.keys()) if (k.startsWith('mcsa-help') && (await (await caches.open(k)).match('/help'))) return 'kept';
    return 'not-kept';
  });
  expect(failed, 'a chunk really failed during install').toBe(1);
  expect(state).toBe('kept');
});
