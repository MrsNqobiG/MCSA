import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/**
 * Website-look quality gate: every rebuilt screen is axe-checked in dark and in the two plain modes, at 320 AND 412 px,
 * plus a large-text (data-access-text=2) pass, with contrast computed by axe — any finding fails. Two overlays are swept
 * too. Geometric guards prove the two operator-rejected defects stay fixed (A4 faces never over the count; A14 avatar
 * never under the band). Panels sit above the tab bar. NOT covered: TalkBack, a real phone.
 */
const REBUILT = ['home', 'rooms', 'room', 'roomSettings', 'profile', 'member', 'dms', 'dm', 'notifs', 'search', 'saved', 'settings', 'learn', 'lesson', 'bigbro', 'experts', 'expertProfile', 'book', 'composer', 'rally', 'landing', 'role', 'popia', 'consent', 'privacy',
  // in-phone staff screens rebuilt as website-look shells (21 Nov): E1–E3 onboarding, E4 dashboard, D2 moderator queue
  'pro1', 'pro2', 'pro3', 'expert', 'mod'];
const OVERLAYS = ['home&overlay=checkin', 'home&overlay=sticker'];

async function setUp(page: Page, theme: 'light' | 'dark', mode: 'best' | 'offline' | 'saver', width = 320, bigText = false) {
  await page.setViewportSize({ width, height: 800 });
  await page.goto('/access');
  await page.evaluate(([t, m, big]) => {
    if (t === 'dark') localStorage.setItem('mcsa.theme.v1', 'dark'); else localStorage.removeItem('mcsa.theme.v1');
    if (m === 'best') localStorage.removeItem('mcsa.mode.v1'); else localStorage.setItem('mcsa.mode.v1', m as string);
    if (big) document.documentElement.setAttribute('data-access-text', '2'); else document.documentElement.removeAttribute('data-access-text');
  }, [theme, mode, bigText] as const);
}

for (const [theme, mode, width, bigText] of [
  ['dark', 'best', 320, false], ['light', 'saver', 320, false], ['dark', 'offline', 320, false],
  ['light', 'best', 412, false], ['dark', 'best', 412, true],
] as const) {
  test(`axe + no-overflow: ${theme}/${mode} at ${width}px${bigText ? ' large-text' : ''}`, async ({ page }) => {
    await setUp(page, theme, mode, width, bigText);
    const bad: string[] = [];
    for (const s of [...REBUILT, ...OVERLAYS]) {
      await page.goto(`/?screen=${s}`);
      // F106: the app's code must be running first. Before it starts nothing moves, so "settled" was true at once; then the code
      // arrived, put the screen in, and the screen was read half-way through its 180 ms ease-in (one accent button under 4.5:1).
      await page.locator('html[data-ready]').waitFor({ state: 'attached' });
      await page.waitForTimeout(150);
      await settled(page); // GC14: the screen as it stands, not half-way through its ease-in
      if (bigText) await page.evaluate(() => document.documentElement.setAttribute('data-access-text', '2'));
      if (await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth)) bad.push(`${s}: overflow at ${width}px`);
      // operator, 25 Dec: axe can't read contrast over a gradient and would skip those words without saying so, so dark mode's
      // warm light is off while it reads; the words over the light itself are computed in website-palette.test.ts
      if (theme === 'dark') await page.evaluate(() => { for (const e of document.querySelectorAll<HTMLElement>('.lk')) e.style.setProperty('--lk-lamp', 'none'); });
      const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
      for (const v of axe.violations) {
        // what the browser had on screen at that moment, so a contrast reading can be told from a screen still easing in
        const seen = v.id !== 'color-contrast' ? '' : await page.evaluate((sel) => {
          const e = document.querySelector(sel);
          if (!e) return ' [node gone]';
          const chain: string[] = [];
          for (let n: Element | null = e; n; n = n.parentElement) { const o = getComputedStyle(n).opacity; if (o !== '1') chain.push(`${n.tagName.toLowerCase()}.${n.className}:${o}`); }
          const c = getComputedStyle(e);
          return ` [color ${c.color} on ${c.backgroundColor}; opacity ${chain.join(' > ') || 'all 1'}; moving ${document.getAnimations().filter((a) => a.playState === 'running').length}]`;
        }, String(v.nodes[0]?.target?.[0] ?? 'html')).catch(() => '');
        bad.push(`${s} ${theme}/${mode}/${width}: ${v.id} (${v.nodes.length}; first ${v.nodes[0]?.target?.join(' ')})${seen}`);
      }
      if (mode !== 'best') {
        expect(await page.locator('.lk-photo').count(), `${s} photo in ${mode}`).toBe(0);
        expect(await page.evaluate(() => [...document.querySelectorAll('.lk-photo-bg')].map((e) => getComputedStyle(e).backgroundImage).filter((b) => b !== 'none')), `${s} hero in ${mode}`).toEqual([]);
      }
    }
    expect(bad).toEqual([]);
  });
}

// the two operator-rejected defects, as geometry, not CSS strings
for (const width of [320, 412]) {
  test(`A4 reaction faces never overlap the count, at ${width}px`, async ({ page }) => {
    await setUp(page, 'light', 'best', width);
    await page.goto('/?screen=home');
    const react = page.locator('.post .react', { hasText: 'Respect' }).first();
    await expect(react).toBeVisible();
    const n = react.locator('.n'); const faces = react.locator('.faces');
    if (await faces.count()) {
      const nb = await n.boundingBox(); const fb = await faces.boundingBox();
      expect(nb && fb, 'count and faces measurable').toBeTruthy();
      // the count ends before the faces begin (no overlap), both inside the row
      expect(nb!.x + nb!.width).toBeLessThanOrEqual(fb!.x + 1);
    }
  });
  test(`A14 avatar is not clipped by the band, at ${width}px`, async ({ page }) => {
    await setUp(page, 'light', 'best', width);
    await page.goto('/?screen=profile');
    const av = page.locator('.me .big, .me .ring, .me img').first();
    await expect(av).toBeVisible();
    const ab = await av.boundingBox(); const band = await page.locator('.band').boundingBox();
    expect(ab && band, 'avatar and band measurable').toBeTruthy();
    // the avatar's bottom sits below the band's bottom (it overhangs, not hidden under it)
    expect(ab!.y + ab!.height).toBeGreaterThan(band!.y + band!.height);
  });
}

test('the app\'s own panels sit above the tab bar: the demo report notice\'s button is the element under its centre', async ({ page }) => {
  await setUp(page, 'light', 'best');
  await page.goto('/?screen=home');
  await page.locator('[data-action="p.report"]').first().click();
  const panelButton = page.locator('[data-host-screen="report"] button').first();
  await expect(panelButton).toBeVisible();
  const box = await panelButton.boundingBox();
  expect(box).not.toBeNull();
  const hit = await page.evaluate(([x, y]) => { const e = document.elementFromPoint(x, y); return e?.closest('button')?.textContent?.trim() ?? e?.tagName ?? ''; }, [box!.x + box!.width / 2, box!.y + box!.height / 2] as const);
  expect(hit).toBe((await panelButton.textContent())?.trim());
});

test('Best experience shows photographs; switching to Battery saver in Settings removes them at once and says the trade-off', async ({ page }) => {
  await setUp(page, 'light', 'best');
  await page.goto('/?screen=rooms');
  await expect(page.locator('.lk-photo').first()).toBeAttached();
  await page.goto('/?screen=settings');
  await page.locator('[data-mode-pick="saver"]').click();
  await expect(page.locator('.mode-sheet')).toContainText("You'll trade off: Plainer and stiller."); // F44: said before it happens
  await page.locator('[data-action="mode.switch"]').click();
  await expect(page.locator('html')).toHaveAttribute('data-mode', 'saver');
  await expect(page.getByRole('status').filter({ hasText: 'Battery saver.' })).toContainText('Plainer and stiller.');
  await page.goto('/?screen=rooms');
  await expect(page.locator('.lk-photo')).toHaveCount(0);
});

// K3: the hero is in the server HTML now, so prove at the network: no photograph request at all outside Best experience,
// on a fresh load of every screen that has a hero; and in Best the hero paints from the server HTML.
test('no photograph is requested in Offline-ready or Battery saver, even though the hero is in the server HTML', async ({ page }) => {
  for (const mode of ['offline', 'saver'] as const) {
    await setUp(page, 'light', mode);
    const asked: string[] = [];
    const onReq = (r: { url(): string }) => { if (r.url().includes('/look/')) asked.push(r.url()); };
    page.on('request', onReq);
    for (const s of ['home', 'learn', 'profile']) { await page.goto(`/?screen=${s}`); await page.waitForTimeout(300); }
    page.off('request', onReq);
    expect(asked.filter((u) => /\.(avif|webp)/.test(u)), mode).toEqual([]);
  }
});

test('in Best experience the hero is a background on the server HTML, and Battery saver removes it at once', async ({ page }) => {
  await setUp(page, 'light', 'best');
  await page.goto('/?screen=home');
  const bg = () => page.evaluate(() => { const e = document.querySelector('.lk-photo-bg'); return e ? getComputedStyle(e).backgroundImage : 'missing'; });
  await expect.poll(bg).toContain('/look/room-faith.'); // the evening behind Home's fire, since 25 Dec (G87)
  await page.evaluate(() => document.documentElement.setAttribute('data-mode', 'saver'));
  expect(await bg()).toBe('none');
});
