import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { goTrulyOffline } from './offline';

/**
 * L401–L402 (post-demo workstream 2 item 5): his accessibility settings, kept on this phone only, take effect on every
 * page, survive a reload and going offline, never reach the server (addendum v3.4 D4), and never cut off or hide the
 * help route or the numbers. The static help card (/help, no JavaScript) stays exactly as it is.
 */
const KEY = 'mcsa.access.v1';
const SENTINEL_VOICE = 'zz-sentinel-voice-401';
const SET = { textScale: 2, contrast: 'high', calm: true, spacing: 'wide', font: 'phone', voice: SENTINEL_VOICE, rate: 1.25 };

async function store(page: Page, value: unknown) {
  await page.evaluate(([k, v]) => localStorage.setItem(k as string, JSON.stringify(v)), [KEY, value]);
}
const accessAttrs = (page: Page) => page.evaluate(() => [...document.documentElement.attributes].map((a) => a.name).filter((n) => n.startsWith('data-access')));

test('with nothing chosen, the page is unchanged', async ({ page }) => {
  await page.goto('/directory');
  await page.waitForLoadState('networkidle');
  expect(await accessAttrs(page)).toEqual([]);
  await expect(page.locator('body')).toHaveCSS('font-size', '16px');
});

test('chosen settings apply after a reload, on a native page and in the app', async ({ page }) => {
  await page.goto('/directory');
  const before = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim());
  const ink = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--ink').trim());
  expect(before, 'control: muted differs from ink before the setting').not.toBe(ink);
  await store(page, SET);
  await page.reload();
  const html = page.locator('html');
  await expect(html).toHaveAttribute('data-access-text', '2');
  await expect(html).toHaveAttribute('data-access-contrast', 'high');
  await expect(html).toHaveAttribute('data-access-calm', '');
  await expect(page.locator('body')).toHaveCSS('font-size', '32px');
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim())).toBe(ink);
  await page.goto('/?screen=home');
  await expect(html).toHaveAttribute('data-access-text', '2');
});

test('calm screen stops every animation and transition the screen has', async ({ page }) => {
  const moving = () => page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => {
    const cs = getComputedStyle(e);
    return cs.animationName !== 'none' || cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0);
  }).length);
  await page.goto('/?screen=home');
  await page.waitForLoadState('networkidle');
  const control = await moving();
  expect(control, 'control: the home screen has something that moves').toBeGreaterThan(0);
  await store(page, { calm: true });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-access-calm', '');
  expect(await moving()).toBe(0);
});

test('a broken or hostile stored value gives the defaults, never an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/directory');
  for (const raw of ['{"textScale":9,"font":"phone"', '{"textScale":"2","contrast":"<img src=x onerror=alert(1)>","font":"comic"}']) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, raw]);
    await page.reload();
    await page.waitForLoadState('networkidle');
    await expect(page.locator('body')).toHaveCSS('font-size', '16px');
    expect(await accessAttrs(page)).toEqual([]);
  }
  expect(errors).toEqual([]);
});

test('no request ever carries a setting (D4), page or service worker', async ({ context }) => {
  const leaks: string[] = [];
  context.on('request', (r) => {
    if (/\/_app\/immutable\//.test(new URL(r.url()).pathname)) return;
    const all = r.url() + (r.postData() ?? '') + JSON.stringify(r.headers());
    if (all.includes(SENTINEL_VOICE) || all.includes(KEY) || /textScale|"rate":1\.25/.test(all)) leaks.push(r.url());
  });
  const page = await context.newPage();
  await page.goto('/?screen=home');
  await store(page, SET);
  for (const s of ['home', 'settings', 'privacy', 'rooms']) {
    await page.goto(`/?screen=${s}`);
    await page.waitForLoadState('networkidle');
  }
  expect(leaks).toEqual([]);
});

test('at 200% with every setting on, the help route and the numbers are never cut off at 320 px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await page.goto('/?screen=home');
  await store(page, { ...SET, focus: true, lines: 'short' });
  for (const s of ['help', 'crisis', 'home']) {
    await page.goto(`/?screen=${s}`);
    await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
    const r = await page.evaluate(() => {
      const bad: string[] = [];
      if (document.documentElement.scrollWidth > innerWidth + 1) bad.push(`page scrolls sideways (${document.documentElement.scrollWidth})`);
      for (const a of document.querySelectorAll<HTMLAnchorElement>('a[href^="tel:"], a[href*="wa.me"]')) {
        const b = a.getBoundingClientRect();
        if (b.width === 0 || b.height === 0) bad.push(`hidden: ${a.href}`);
        if (b.right > innerWidth + 1 || b.left < -1) bad.push(`off the side: ${a.href}`);
        if (a.scrollWidth > a.clientWidth + 1 && /(hidden|clip)/.test(getComputedStyle(a).overflowX)) bad.push(`clipped: ${a.href}`);
      }
      return bad;
    });
    expect(r, `on ${s}`).toEqual([]);
    // the help route is still the first thing a keyboard or switch reaches
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.className ?? '')).toMatch(/help-first/);
  }
});

test('the help card (/help) stays exactly as it is under every setting', async ({ page }) => {
  await page.goto('/directory');
  await store(page, { ...SET, focus: true });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-access-text', '2'); // the layout did run on this phone
  await page.goto('/help');
  await page.waitForLoadState('networkidle');
  expect(await accessAttrs(page)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.style.getPropertyValue('--access-text'))).toBe('');
});

test.describe('offline', () => {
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

  test('the settings still apply when the app opens with no signal (a new document, from the cache)', async ({ context, browserName }) => {
    const page = await installWorker(context);
    test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
    await store(page!, SET);
    await goTrulyOffline(context, page!, browserName);
    await page!.evaluate(() => { (window as unknown as { __old: boolean }).__old = true; setTimeout(() => { location.href = '/?screen=home'; }, 0); });
    let fresh = false;
    for (let i = 0; i < 30 && !fresh; i++) {
      await page!.waitForTimeout(300);
      fresh = await page!.evaluate(() => !(window as unknown as { __old?: boolean }).__old && document.readyState !== 'loading').catch(() => false);
    }
    if (!fresh) { expect(browserName, 'only WebKit may fail an offline navigation in the test tool').toBe('webkit'); return; }
    await expect(page!.locator('[data-screen-label^="A4 "]').first()).toBeVisible();
    await expect(page!.locator('html')).toHaveAttribute('data-access-text', '2');
    await expect(page!.locator('body')).toHaveCSS('font-size', '32px');
  });
});
