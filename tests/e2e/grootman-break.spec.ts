import { randomBytes } from 'node:crypto';
import { test, expect, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { settled, signInAsSyntheticAdmin } from './targets';

/** F148 (N52, GM-11, GM-34, GM-45) — a grootman takes a break and comes back, through the real screens; what his man and the team see. */
const VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const };
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  for (const theme of ['light', 'dark']) {
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
    await page.evaluate(() => Promise.all(document.getAnimations().map((x) => x.finished.catch(() => null))));
    expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${page.url()} ${theme} ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
  }
};
const signUp = async (ctx: BrowserContext, origin: string, handle: string) => {
  const r = await ctx.request.post(origin + '/api/auth/signup', { data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }, headers: { origin } });
  expect(r.ok(), 'signup').toBeTruthy();
};
const words = (iso: string) => new Date(`${iso}T12:00:00+02:00`).toLocaleDateString('en-ZA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'Africa/Johannesburg' });

test('he takes a break with a day, changes it, and comes back; his man is told and has somewhere to turn', async ({ browser, baseURL }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  test.setTimeout(150_000);
  const origin = baseURL!, tag = randomBytes(4).toString('hex'), [hm, hg] = [`gk_${tag}`, `gr_${tag}`];
  const db = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
  const ctxs = await Promise.all([0, 1].map(() => browser.newContext({ ...VP, baseURL: origin })));
  try {
    await signUp(ctxs[0], origin, hm); await signUp(ctxs[1], origin, hg);
    const [man, groot] = await Promise.all(ctxs.map((c) => c.newPage()));
    // nobody walks with him yet: nothing to pause
    await groot.goto('/grootman/break');
    await expect(groot.getByRole('status')).toContainText("You don't walk with anyone yet");
    await db.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, created) SELECT m.id, g.id, 'e2e', '2026-06-03T10:00:00Z' FROM operational.accounts m, operational.accounts g WHERE m.handle = $1 AND g.handle = $2`, [hm, hg]);
    await groot.goto('/grootman');
    await expect(groot.locator('main[data-screen-code="N52"]')).toHaveAttribute('data-break', 'off');
    await expect(groot.getByRole('link', { name: hm })).toContainText('Together since 3 June 2026');
    await expect(groot.locator('main')).toContainText('You walk with one man. A grootman starts with at most 3.');
    await clean(groot);

    await groot.getByRole('link', { name: 'Take a break' }).click();
    await expect(groot.getByRole('heading', { name: 'Take a break' })).toBeVisible();
    await clean(groot);
    // a day that is not allowed is refused by the server too, and what he picked stays
    await groot.getByRole('radio', { name: 'Until a day' }).check();
    const day = groot.getByLabel("The day you're back");
    await day.evaluate((el: HTMLInputElement) => { el.removeAttribute('min'); el.removeAttribute('max'); });
    await day.fill('2026-01-01');
    await groot.getByRole('button', { name: 'Start my break' }).click();
    await expect(groot.getByRole('alert')).toContainText('Pick a day from tomorrow');
    await expect(day).toHaveValue('2026-01-01');
    const [first, second] = (await db.query(`SELECT ((now() AT TIME ZONE 'Africa/Johannesburg')::date + d)::text AS d FROM unnest(ARRAY[7, 9]) d ORDER BY d`)).rows.map((r) => r.d as string);
    await day.fill(first);
    await groot.getByRole('button', { name: 'Start my break' }).click();
    await expect(groot).toHaveURL(/\/grootman$/);
    await expect(groot.locator('main')).toHaveAttribute('data-break', 'on');
    await expect(groot.locator('main')).toContainText(`Until ${words(first)}. Your men know`);
    await clean(groot);

    // his man: told once, on his own screen, with somewhere to turn
    await man.goto('/?screen=bigbro');
    const away = man.locator('[data-screen-label="A25 My grootman"] [data-away]');
    await expect(away).toContainText(`He is on a break until ${words(first)}.`);
    await expect(away.getByRole('link', { name: 'Ask for another grootman' })).toHaveAttribute('href', '/grootman/ask');
    await clean(man);
    const told = async (why: string) => ((await (await man.request.get('/api/notifications')).json()).notifications ?? []).filter((x: { why: string }) => x.why === why).length;
    await expect.poll(() => told('grootAway')).toBe(1);

    // the team: an admin sees which man has nobody; a member never can
    expect((await man.request.get('/admin/grootmen')).status()).toBe(403); expect((await man.request.get('/admin/grootmen/settings')).status()).toBe(403);
    const desk = await browser.newContext({ ...VP, baseURL: origin });
    try {
      const ad = await desk.newPage();
      if (await signInAsSyntheticAdmin(ad)) {
        await ad.goto('/admin/grootmen/settings'); await expect(ad.locator('[data-state="open"]')).toContainText('Hours for messages'); await expect(ad.locator('[data-state="decided"]')).toContainText('3 at most to start');
        await ad.goto('/admin/grootmen');
        const row = ad.locator('li', { hasText: hg });
        await expect(row).toContainText(`Back on ${words(first)}.`);
        await expect(row).toContainText(`Walks with: ${hm}`);
        await clean(ad);
      } else console.error('NO SYNTHETIC ADMIN — the admin part DID NOT RUN');
    } finally { await desk.close(); }

    // another day: the same break, and his man is not told a second time
    await groot.getByRole('link', { name: "I'm back, or change the day" }).click();
    await clean(groot);
    await groot.getByLabel("The day you're back").fill(second);
    await groot.getByRole('button', { name: 'Save the change' }).click();
    await expect(groot.locator('main')).toContainText(`Until ${words(second)}.`);
    await man.reload();
    await expect(away).toContainText(words(second));
    expect(await told('grootAway')).toBe(1);

    // back
    await groot.goto('/grootman/break');
    await groot.getByRole('button', { name: "I'm back" }).click();
    await expect(groot.locator('main[data-screen-code="N52"]')).toHaveAttribute('data-break', 'off');
    await man.reload();
    await expect(man.getByRole('heading', { name: `@${hg}` })).toBeVisible();
    await expect(away).toHaveCount(0);
    await expect.poll(() => told('grootBack')).toBe(1);
    expect((await db.query('SELECT ended_at IS NOT NULL AS over FROM operational.grootman_breaks b JOIN operational.accounts a ON a.id = b.grootman_id WHERE a.handle = $1', [hg])).rows).toEqual([{ over: true }]);
  } finally { await Promise.all(ctxs.map((c) => c.close())); await db.end(); }
});
