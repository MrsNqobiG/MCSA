import { appSaved } from './offline';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import { signInAsDemoModerator } from './targets';
import { NUMBERS } from './lines';

/**
 * F65: what a man sees when his phone's store of kept files stops answering, the network stops answering, or both. Before
 * the fix /help stayed blank for as long as it was watched (45 s), with the connection working. The worker's own steps and
 * limits are tested one by one in tests/tier1/sw-stall.test.ts; here the real worker, in the built app, is stopped the same way.
 * Chromium only (CHROMIUM_ONLY in playwright.config.ts): no other test browser lets a test inside the service worker.
 */
const NOTICE = '#not-ready';

test.describe('the worker\'s store or network never answers', () => {
  test.use({ serviceWorkers: 'allow' });

  async function withWorker(context: BrowserContext, staff = false) {
    const page = await context.newPage();
    if (staff) test.skip(!(await signInAsDemoModerator(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await page.goto('/');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await appSaved(page); // G63
    await page.close();
  }
  /** `network` is a pattern of addresses that never answer. The abort is honoured, as a real request honours it. */
  async function stop(context: BrowserContext, what: { store: boolean; network?: string }) {
    await context.serviceWorkers()[0].evaluate(({ store, network }) => {
      const never = () => new Promise<never>(() => {});
      if (store) { CacheStorage.prototype.match = never; CacheStorage.prototype.open = never; }
      if (network === undefined) return;
      const real = globalThis.fetch;
      globalThis.fetch = (r, o) => new RegExp(network).test(typeof r === 'string' ? r : (r as Request).url)
        ? new Promise((_, no) => o?.signal?.addEventListener('abort', () => no(new DOMException('late', 'AbortError')))) : real(r, o);
    }, what);
  }
  const open = async (context: BrowserContext, url: string) => { const page = await context.newPage(); void page.goto(url).catch(() => {}); return page; };

  test('the store never answers: /help, Home and a staff page all open and work', async ({ context }) => {
    await withWorker(context, true);
    await stop(context, { store: true });
    const help = await open(context, '/help');
    await expect(help.locator(NUMBERS).first()).toBeVisible({ timeout: 4000 });
    const home = await open(context, '/?screen=home');
    await expect(home.locator('html[data-ready]')).toBeAttached({ timeout: 15_000 });
    await home.locator('button.tab.help').click();
    await expect(home.locator(NUMBERS).first()).toBeVisible();
    const verify = await open(context, '/verify?why=probe');
    await expect(verify.locator('html[data-ready]')).toBeAttached({ timeout: 15_000 });
    await expect(verify.getByRole('heading', { name: 'Verify experts' })).toBeVisible();
  });

  test('the store is only slow and there is no signal: the full kept card and the working app still open', async ({ context }) => {
    await withWorker(context);
    await context.serviceWorkers()[0].evaluate(() => {
      const real = CacheStorage.prototype.match;
      CacheStorage.prototype.match = async function (...a) { await new Promise((r) => setTimeout(r, 2500)); return real.apply(this, a); };
      globalThis.fetch = () => Promise.reject(new TypeError('no signal'));
    });
    const help = await open(context, '/help');
    await expect(help.locator(NUMBERS).first()).toBeVisible({ timeout: 5000 });
    expect(await help.evaluate(() => (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming).responseStatus)).toBe(200); // the card itself; the worker's own numbers answer 503
    const home = await open(context, '/?screen=home');
    await expect(home.locator('html[data-ready]')).toBeAttached({ timeout: 25_000 });
    await home.locator('button.tab.help').click();
    await expect(home.locator(NUMBERS).first()).toBeVisible();
  });

  test('first visit cut short (G63): the card is kept but not all of the app, so Home with no signal is the numbers, never half a page', async ({ context }) => {
    // the worker's own requests for scripts fail, the page's do not: the signal went while the rest was being saved
    await context.route('**/_app/immutable/**', (r) => r.request().serviceWorker() ? r.abort() : r.continue());
    const page = await context.newPage();
    await page.goto('/?screen=home');
    await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
    await context.setOffline(true);
    for (const url of ['/', '/?screen=home', '/?screen=help']) {
      const next = await open(context, url);
      await expect(next.locator(NUMBERS).first(), url).toBeVisible({ timeout: 10_000 });
      await next.close();
    }
  });

  test('neither answers: /help and Home give the numbers to tap; a staff page says there is no connection', async ({ context }) => {
    await withWorker(context, true);
    await stop(context, { store: true, network: '.' });
    const help = await open(context, '/help');
    await expect(help.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 6000 });
    const home = await open(context, '/?screen=home');
    await expect(home.locator('a[href^="tel:"]').first()).toBeVisible({ timeout: 10_000 });
    const verify = await open(context, '/verify?why=probe');
    await expect(verify.getByRole('heading', { name: 'No connection' })).toBeVisible({ timeout: 35_000 });
  });

  test('the page comes but none of its files do: it is drawn, it says so, and help still opens', async ({ context }) => {
    await withWorker(context);
    await stop(context, { store: true, network: '/_app/|-boot\\.js' });
    const home = await open(context, '/?screen=home');
    await expect(home.locator('main.phone')).toBeVisible({ timeout: 10_000 });
    await expect(home.locator(NOTICE)).toBeVisible({ timeout: 20_000 });
    await home.locator('button.tab.help').click();
    await expect(home.locator(NUMBERS).first()).toBeVisible({ timeout: 6000 });
  });
});
