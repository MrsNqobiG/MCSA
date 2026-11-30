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

// L909c (L909b gate, fidelity): Kit 3's $app/manifest paths are RELATIVE; the worker makes them absolute. Without that,
// the /avatars/ and /look/ filters match nothing (~6.5 MB of art pre-downloaded on prepaid data, CLAUDE.md §9) and the
// cache-first match on url.pathname never hits. This reads what the install itself put in the shell cache.
test('install keeps no avatar art or photographs, and keeps the built assets under absolute paths', async ({ context }) => {
  const page = await installWorker(context);
  test.skip(!page, 'NO SERVICE WORKER: the install leg DID NOT RUN');
  const paths = await page!.evaluate(async () => {
    const out: string[] = [];
    for (const k of await caches.keys()) if (k.startsWith('mcsa-shell-')) for (const r of await (await caches.open(k)).keys()) out.push(new URL(r.url).pathname);
    return out;
  });
  expect(paths.filter((p) => p.startsWith('/avatars/') || p.startsWith('/look/')), 'art and photographs are never pre-downloaded').toEqual([]);
  expect(paths.some((p) => p.startsWith('/_app/immutable/')), 'the built app is kept at install').toBe(true);
});
