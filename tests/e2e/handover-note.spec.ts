import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { signInAsSyntheticExpert, submitForm } from './targets';

/** F357 (PR-46): he hands a session over and writes a note; the man reads it first, books the colleague, passes it on, and stops it. Three phones at 320 px.
 *  Who may open what, and that the words are sealed: tests/tier1/handover-note.test.ts. */
const clean = async (page: Page) => {
  await page.waitForLoadState(); // F354
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), page.url()).toBe(true);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};
test('a handover note goes to the man first, and to the colleague only when he passes it on', async ({ browser, baseURL }) => {
  test.setTimeout(120_000);
  const origin = baseURL!, VP = { viewport: { width: 320, height: 640 }, ignoreHTTPSErrors: true, serviceWorkers: 'block' as const, reducedMotion: 'reduce' as const, baseURL: origin }, all = await Promise.all([1, 2, 3].map(() => browser.newContext(VP))), [ec, cc, mc] = all;
  try {
    const e = await ec.newPage(), c = await cc.newPage(), m = await mc.newPage(), expert = await signInAsSyntheticExpert(e), mate = await signInAsSyntheticExpert(c); test.skip(!expert || !mate, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    const tag = Math.random().toString(36).slice(2, 10), man = 'hn_' + tag, secret = `synthetic: walks help him ${tag}`, soon = new Date(Date.now() + 3 * 86_400_000), day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][soon.getUTCDay()];
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle: man, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] } })).ok()).toBeTruthy();
    const book = async (who: string) => expect((await mc.request.post('/api/bookings', { headers: { origin }, data: { expertHandle: who, mode: 'Text', day, time: '12:00' } })).ok()).toBeTruthy(), press = (p: Page, name: string) => submitForm(p, p.getByRole('button', { name }));
    await book(expert as string); await m.goto('/bookings/handover'); await expect(m.locator('main')).toContainText('Nobody has written a note'); await clean(m);

    // he hands the session over; without the man's yes there is nothing to write
    await e.goto('/expert/handover'); await e.getByRole('checkbox', { name: man }).check(); await e.getByLabel('Name a colleague').selectOption(mate as string); await press(e, 'Tell these men');
    await expect(e.locator('[data-called]')).toContainText("He hasn't said yes to notes"); await clean(e);
    await m.goto('/bookings/notes'); await press(m, 'Yes, they may keep notes'); await e.goto('/expert/handover'); await e.getByRole('link', { name: `Write a note about ${man} for ${mate}` }).click(); await clean(e);
    await e.getByLabel('Your note').fill(secret); await press(e, 'Send it to him'); await expect(e.getByRole('status')).toContainText('He reads it first'); await clean(e);

    // the man reads it; the colleague has nothing yet
    await m.goto('/bookings'); await m.getByRole('link', { name: 'Notes to pass on' }).click(); await m.getByText('Read the note').click(); await expect(m.getByText(secret)).toBeVisible(); await expect(m.locator('main')).toContainText(`book ${mate} first`); await clean(m);
    await c.goto('/expert/handover'); await expect(c.locator('main')).not.toContainText(man);
    await book(mate as string); await c.reload(); await expect(c.locator('[data-passed]')).toHaveCount(0);
    await m.goto('/bookings/handover'); await clean(m); await press(m, 'Yes, pass it on'); await expect(m.getByRole('status')).toContainText('Passed on.'); await clean(m);

    // now he can open it, and it says so in the man's own log
    await c.goto('/expert/handover'); await clean(c); await c.getByRole('link', { name: `About ${man}, from ${expert}` }).click(); await expect(c.locator('main')).not.toContainText(secret); await press(c, 'Open the note'); await expect(c.locator('[data-note]')).toHaveText(secret); await clean(c);
    await m.goto('/bookings/handover'); await press(m, 'Stop'); await expect(m.getByRole('status')).toContainText("can't open it any more"); await clean(m);
    await c.goto(c.url()); await expect(c.locator('main')).toContainText('There is nothing you can open here'); await clean(c);
  } finally { await Promise.all(all.map((x) => x.close())); }
});
