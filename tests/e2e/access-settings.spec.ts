import { appSaved } from './offline';
import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { test as signalTest, openFresh } from './signal';
import { watchPage } from './targets';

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
  expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1');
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
  // a native page renders his text twice as tall, and nothing scrolls sideways. U2 (6 Dec): a page in the website look
  // scales through the look's own seam (--access-text in every size); a page not yet in it, through the browser zoom.
  const scaled = await page.evaluate(() => {
    const h1 = document.querySelector('.lk-page h1');
    if (h1) return { how: 'seam', ok: Math.abs(parseFloat(getComputedStyle(h1).fontSize) - 80) < 1 }; // 40 px design size × 2
    return { how: 'zoom', ok: getComputedStyle(document.body).zoom === '2' };
  });
  expect(scaled.ok, `scaled by ${scaled.how}`).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--muted').trim())).toBe(ink);
  await page.goto('/?screen=home');
  await expect(html).toHaveAttribute('data-access-text', '2');
});

test('calm screen stops every animation and transition, including one added later', async ({ page }) => {
  // the screens have little that moves today, so the control is a moving element added to the page
  const probe = async () => page.evaluate(() => {
    const el = document.createElement('div');
    el.id = 'probe';
    el.style.cssText = 'animation: probe-spin 1s infinite; transition: opacity 1s';
    document.body.append(el);
    const cs = getComputedStyle(el);
    const moving = cs.animationName !== 'none' || parseFloat(cs.transitionDuration) > 0;
    el.remove();
    return moving;
  });
  await page.goto('/?screen=home');
  expect(await probe(), 'control: without calm, a moving element moves').toBe(true);
  await store(page, { calm: true });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-access-calm', '');
  expect(await probe()).toBe(false);
  const moving = await page.evaluate(() => [...document.querySelectorAll('*')].filter((e) => {
    const cs = getComputedStyle(e);
    return cs.animationName !== 'none' || cs.transitionDuration.split(',').some((d) => parseFloat(d) > 0);
  }).length);
  expect(moving).toBe(0);
});

test('a broken or hostile stored value gives the defaults, never an error', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto('/directory');
  // GC19: let the app finish starting. On a slow machine it starts after the load event, and WebKit reports a stylesheet
  // our own reload cancelled ("Load request cancelled") as a page error. Every error from a settled page still fails this.
  await page.waitForLoadState('networkidle');
  for (const raw of ['{"textScale":9,"font":"phone"', '{"textScale":"2","contrast":"<img src=x onerror=alert(1)>","font":"comic"}']) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [KEY, raw]);
    await page.reload();
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1');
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
      if (/screen=help/.test(location.search) && !document.querySelector('a[href^="tel:"]')) bad.push('no call link on the help screen');
      // A7 routes to the numbers by its own buttons (the design), so there it is the first route that must show
      if (/screen=crisis/.test(location.search)) { const b = [...document.querySelectorAll('button')].find((x) => /Talk to a human now/.test(x.textContent ?? '')); const r = b?.getBoundingClientRect(); if (!r || r.width === 0 || r.right > innerWidth + 1) bad.push('the route to the numbers is hidden or cut off'); }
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
  signalTest.use({ serviceWorkers: 'allow' });

  async function installWorker(context: BrowserContext): Promise<Page | null> {
    const page = await context.newPage();
    await page.goto('/');
    const ready = await page.evaluate(async () => {
      try { await Promise.race([navigator.serviceWorker.ready, new Promise((_, r) => setTimeout(r, 8000))]); return true; } catch { return false; }
    });
    if (!ready) return null;
    await page.reload();
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
    await appSaved(page); // G63
    return page;
  }

  signalTest('the settings still apply when the app opens with no signal (a new document, from the cache)', async ({ context, signal }) => {
    const page = await installWorker(context);
    test.skip(!page, 'NO SERVICE WORKER: the offline leg DID NOT RUN');
    await store(page!, SET);
    await signal.cut(page!);
    await openFresh(page!, '/?screen=home');
    await expect(page!.locator('[data-screen-label^="A4 "]').first()).toBeVisible();
    await expect(page!.locator('html')).toHaveAttribute('data-access-text', '2');
    // the app scales itself (not zoomed): a scaled font size from the seam reaches the screen
    expect(await page!.evaluate(() => getComputedStyle(document.body).zoom)).toBe('1');
    expect(await page!.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-screen-label] *')].some((e) => parseFloat(getComputedStyle(e).fontSize) >= 26))).toBe(true);
  });
});

test.describe('the settings screen (/access)', () => {
  test('a phone that lists two voices under one name still gets the settings, never an error page (L722)', async ({ page }) => {
    await page.addInitScript(() => {
      const v = (name: string) => ({ name, voiceURI: 'same', lang: 'en-US', localService: true, default: false });
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: { getVoices: () => [v('A'), v('B')], addEventListener() {}, removeEventListener() {}, cancel() {}, speak() {} } });
    });
    await page.goto('/access');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility and read-aloud');
    await expect(page.getByRole('radio', { name: 'Biggest (double)' })).toBeVisible();
  });

  test('the help link is the first thing a keyboard reaches', async ({ page }) => {
    await page.goto('/access');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute('href'))).toBe('/help');
  });

  test('a choice applies at once, is announced, says it stays on the phone, and survives a reload', async ({ page }) => {
    const explain = watchPage(page);
    await page.goto('/access');
    await page.getByRole('radio', { name: 'Biggest (double)' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
    await expect(page.getByRole('status')).toContainText('Saved on this phone');
    const sw = page.getByRole('switch', { name: /High contrast/ });
    await sw.check();
    await expect(sw).toBeChecked();
    await page.reload();
    await explain(() => expect(page.locator('html')).toHaveAttribute('data-access-contrast', 'high'));
    await expect(page.getByRole('switch', { name: /High contrast/ })).toBeChecked();
    await expect(page.getByRole('radio', { name: 'Biggest (double)' })).toBeChecked();
    // native page: zoomed, and nothing scrolls sideways at 320 px
    await page.setViewportSize({ width: 320, height: 640 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
    await page.getByRole('button', { name: 'Put everything back' }).click();
    await expect(page.locator('html')).not.toHaveAttribute('data-access-text', /.*/);
  });

  // GC14 (CI, WebKit: on the second load of /access his kept settings did not come back). Whatever the phone's voice engine
  // does, his own settings must still be applied: they are read from storage and need no voice.
  test('a voice engine that fails never costs him his kept settings', async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2, contrast: 'high' }));
      localStorage.setItem('mcsa.theme.v1', 'dark');
      Object.defineProperty(globalThis, 'speechSynthesis', { configurable: true, value: { getVoices() { throw new Error('synthetic voice failure'); }, cancel() {}, speak() {} } });
    });
    await page.goto('/access');
    await expect(page.locator('html')).toHaveAttribute('data-access-contrast', 'high');
    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await expect(page.getByRole('switch', { name: /High contrast/ })).toBeChecked();
  });

  test('a change in one tab reaches the other', async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto('/access');
    await b.goto('/directory');
    await a.getByRole('switch', { name: /Calm screen/ }).check();
    await expect(b.locator('html')).toHaveAttribute('data-access-calm', '');
  });

  test('read the help numbers aloud: the card\'s own lines, from the phone\'s voice', async ({ page }) => {
    await page.addInitScript(() => {
      const spoken: string[] = [];
      (window as unknown as { __spoken: string[] }).__spoken = spoken;
      class U { voice: unknown = null; lang = ''; rate = 1; constructor(public text: string) {} }
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U });
      Object.defineProperty(window, 'speechSynthesis', { value: {
        getVoices: () => [{ name: 'Test', voiceURI: 'test', lang: 'en-ZA', localService: true }],
        speak: (u: U) => spoken.push(u.text), cancel: () => {}, addEventListener() {}, removeEventListener() {}
      } });
    });
    await page.goto('/access');
    await page.getByRole('button', { name: 'Read the help numbers aloud' }).click();
    const spoken = await page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken);
    const { crisisLines } = await import('../../src/lib/generated/crisis-lines');
    const digits = (n: string) => n.replace(/[^0-9]/g, '').split('').join(' ');
    const pending = (l: object) => (l as { pending?: boolean }).pending === true;
    expect(spoken).toHaveLength(crisisLines.filter((l) => !pending(l)).length); // one utterance per checked line
    for (const l of crisisLines) {
      if (pending(l)) expect(spoken.join(' ')).not.toContain(digits(l.number)); // the voice never sounds surer than the card
      else expect(spoken.join(' ')).toContain(digits(l.number));
    }
    await expect(page.getByRole('button', { name: 'Stop reading' })).toBeVisible();
  });

  test('voices that share an id, or have none, never take the settings away (G25)', async ({ page }) => {
    await page.addInitScript(() => {
      const v = (name: string, voiceURI: string) => ({ name, voiceURI, lang: 'en-GB', localService: true });
      Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: () => [v('one', 'x'), v('two', 'x'), v('three', ''), v('four', '')], cancel() {}, speak() {} } });
    });
    await page.goto('/access');
    await page.getByRole('radio', { name: 'Biggest (double)' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility and read-aloud');
  });
  test('with no voice for the language, it says so plainly', async ({ page }) => {
    await page.addInitScript(() => { Object.defineProperty(window, 'speechSynthesis', { value: undefined }); });
    await page.goto('/access');
    await expect(page.getByText(/has no voice for this language yet/)).toBeVisible();
  });
  test('a voice engine that throws never takes the settings away (G23)', async ({ page }) => {
    await page.addInitScript(() => {
      const broken = () => { throw new Error('synthetic: no voice backend'); };
      Object.defineProperty(window, 'speechSynthesis', { value: { getVoices: broken, addEventListener: broken, removeEventListener: broken, cancel: broken, speak: broken } });
    });
    await page.goto('/access');
    await expect(page.getByText(/has no voice for this language yet/)).toBeVisible();
    await page.getByRole('radio', { name: 'Biggest (double)' }).check();
    await expect(page.locator('html')).toHaveAttribute('data-access-text', '2');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility and read-aloud');
  });
});

test.describe('L411: the way in from the app', () => {
  test('the first screen\'s chip comes after the help button and opens the settings', async ({ page }) => {
    await page.goto('/?screen=landing');
    const chip = page.getByRole('link', { name: 'Make it easier to read or hear' });
    await expect(chip).toBeVisible();
    // never between a man and the numbers: the help button comes first in the page
    const order = await page.evaluate(() => {
      const all = [...document.querySelectorAll('a, button')];
      const landing = document.querySelector('[data-screen-label^="A0 "]');
      const first = all.findIndex((e) => e.matches('.help-first'));
      const help = all.findIndex((e) => e.getAttribute('data-action') === 'goHelp' && landing?.contains(e));
      const c = all.findIndex((e) => e.getAttribute('data-access-link') === 'chip');
      return { first, help, c };
    });
    expect(order.first).toBe(0); // the help route is still the very first control
    expect(order.help).toBeGreaterThan(0);
    expect(order.c).toBeGreaterThan(order.help); // the chip comes after the landing screen's own help button
    await chip.click();
    await expect(page).toHaveURL(/\/access$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Accessibility and read-aloud');
  });
  test('Settings has an Accessibility and read-aloud row that opens the settings', async ({ page }) => {
    await page.goto('/?screen=settings');
    await page.getByRole('link', { name: /Accessibility and read-aloud/ }).click();
    await expect(page).toHaveURL(/\/access$/);
  });
});
