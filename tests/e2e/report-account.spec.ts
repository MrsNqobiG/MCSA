import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled, signInAsDemoModerator, signInAsSyntheticExpert } from './targets';

/** F218 (PR-54) — a man reports a professional from his booking, a moderator asks for his side, he gives it once, the moderator reads both and closes it. Real screens. */
const clean = async (page: Page) => {
  await settled(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('both sides are read by a person, and the professional never learns who reported it', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, baseURL: origin }, all = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [pc, sc, mc] = all;
  try {
    const p = await pc.newPage(), s = await sc.newPage(), m = await mc.newPage(), pro = await signInAsSyntheticExpert(p), mod = await signInAsDemoModerator(s); test.skip(!pro || !mod, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const man = 'rp_' + Math.random().toString(36).slice(2, 10), secret = 'secret ' + man;
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: pro, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy(); expect((await mc.request.get('/expert/reports')).status()).toBe(403);
    await p.goto('/expert/profile'); await p.getByRole('link', { name: 'Reports about you' }).click(); await expect(p.locator('main')).toContainText('has not asked you about anything'); await clean(p);

    await m.goto('/bookings'); const id = (await (await mc.request.get('/api/bookings')).json()).bookings[0].id;
    await m.goto(`/bookings/confirmation?id=${id}`); await m.getByRole('link', { name: `Report ${pro}` }).click(); await m.getByRole('radio', { name: /Harassment/ }).check();
    await m.getByLabel(/What happened/).fill(secret); await clean(m); await m.getByRole('button', { name: 'Send report' }).click(); await expect(m.getByRole('status')).toContainText('A moderator reads it.');

    await s.goto('/moderate?why=a%20synthetic%20check'); const link = s.locator('article').filter({ hasText: secret }).getByRole('link').first(), href = await link.getAttribute('href'); await link.click();
    await expect(s.getByRole('heading', { name: 'His side' })).toBeVisible(); await clean(s);
    await s.getByLabel('What he should answer').fill(`Did you shame ${man}?`); await s.getByRole('button', { name: 'Ask for his side' }).click(); await expect(s.getByRole('alert')).toContainText('name the man who reported it');
    await expect(s.getByLabel('What he should answer')).toHaveValue(`Did you shame ${man}?`);
    await s.getByLabel('What he should answer').fill('A man says you mocked him. Did you?'); await s.getByRole('button', { name: 'Ask for his side' }).click(); await expect(s.getByRole('status')).toContainText('Asked.'); await expect(s.locator('main')).toContainText('He has not answered yet');

    await p.goto('/?screen=notifs'); await expect(p.locator('main')).toContainText('The team wants to hear your side'); await p.goto('/expert/reports');
    await expect(p.locator('[data-side="waiting"]')).toContainText('A man says you mocked him. Did you?'); const seen = await p.content(); for (const x of [man, secret]) expect(seen).not.toContain(x); await clean(p);
    await p.getByLabel('Your side').fill('I did not mean it that way.'); await p.getByRole('button', { name: 'Send my side' }).click(); await expect(p.getByRole('status')).toHaveText('Sent. The team has your side.');
    await p.reload(); await expect(p.locator('[data-side="given"]')).toContainText('I did not mean it that way.'); await expect(p.getByRole('button', { name: 'Send my side' })).toHaveCount(0); await clean(p);

    await s.goto(href!); await expect(s.locator('main')).toContainText('I did not mean it that way.'); await clean(s); await s.getByRole('link', { name: 'Keep or remove it, on the reports page' }).click();
    const card = s.locator('article').filter({ hasText: secret }); await card.getByLabel(/^Your note/).fill('talked to him'); await card.getByRole('button', { name: 'Close this report' }).click(); await expect(s.locator('article').filter({ hasText: secret })).toHaveCount(0);
    await p.goto('/expert/reports'); await expect(p.locator('[data-side="closed"]')).toContainText('The team has finished with this.'); await expect(p.locator('[data-side="closed"]')).toContainText('Closing it changed nothing of yours.'); await clean(p);
  } finally { await Promise.all(all.map((x) => x.close())); }
});
