import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { signInAsSyntheticExpert, submitForm } from './targets';
import pg from 'pg';

/** G58: N46 with N45 (real, for a verified professional); ON-31, ST-17, BM-27 with BM-28 (nothing behind them, and they say so). */
async function shell(page: Page, code: string) {
  await expect(page.locator(`main[data-screen-code="${code}"]`)).toBeVisible();
  expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
  expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), 'overflows at 320 px').toBe(false);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
}
test.use({ viewport: { width: 320, height: 640 } });

const LINKS = [
  { from: '/welcome/about', link: 'I was given an invite', code: 'ON-31', first: "This is a test version, so you don't need one." },
  { from: '/settings/phone-mode', link: 'When your signal drops', code: 'ST-17', first: 'there is nothing to switch on' },
  { from: '/better-man/courses', link: 'Course awards', code: 'BM-27', first: "Voting isn't built yet" }
];
for (const { from, link, code, first } of LINKS) {
  test(`${code}: reached from ${from}, says what is not built, and offers nothing that pretends`, async ({ page }) => {
    await page.goto(from);
    await page.getByRole('link', { name: link }).click();
    await expect(page.locator('main .lede')).toContainText(first);
    await expect(page.locator('main').locator('button, input, textarea, form')).toHaveCount(0);
    await shell(page, code);
  });
}

test('N46: signed out, a professional page opens nothing', async ({ page }) => {
  expect((await page.goto('/expert/sessions'))?.status()).toBe(403);
});

test('N46: a man asks, the professional confirms from his sessions page, and it moves to Confirmed', async ({ browser }) => {
  test.setTimeout(120_000);
  const size = { viewport: { width: 320, height: 640 } };
  const ex = await (await browser.newContext(size)).newPage();
  const expert = await signInAsSyntheticExpert(ex);
  test.skip(!expert, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const man = await (await browser.newContext(size)).newPage();
  const handle = 'b8_man_' + Math.random().toString(36).slice(2, 10);
  await man.goto('/help');
  expect(await man.evaluate(async ([h, e]) => {
    const post = (u: string, b: unknown) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then((r) => r.status);
    return [await post('/api/auth/signup', { handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }),
      await post('/api/bookings', { expertHandle: e, mode: 'Text', day: 'Thu 18', time: '10:00' })];
  }, [handle, expert as string])).toEqual([200, 200]);

  await ex.goto('/expert');
  await ex.getByRole('link', { name: 'All your sessions and open times' }).click();
  const waiting = ex.getByRole('region', { name: 'Waiting for your answer' });
  await expect(waiting).toContainText(handle);
  await expect(ex.getByRole('region', { name: 'Times men can ask for' }).getByRole('listitem')).toHaveCount(5);
  await shell(ex, 'N46');
  // G78: he moves it while this page is open. The professional can't confirm a time he has not seen (F21).
  const sql = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await sql.connect();
  const moved = await sql.query(`UPDATE operational.bookings b SET starts_at = b.starts_at + interval '15 minutes' FROM operational.accounts a WHERE a.id = b.member_account_id AND a.handle = $1`, [handle]);
  await sql.end();
  expect(moved.rowCount).toBe(1);
  await submitForm(ex, waiting.getByRole('button', { name: new RegExp(`^Confirm ${handle}`) }));
  await expect(ex.getByRole('alert')).toContainText('He has changed the time since you opened this page.');
  await expect(waiting).toContainText(handle);
  await submitForm(ex, waiting.getByRole('button', { name: new RegExp(`^Confirm ${handle}`) }));
  await expect(ex.getByRole('status')).toHaveText('Session confirmed.');
  await expect(waiting).toContainText('No requests waiting.');
  await expect(ex.getByRole('region', { name: 'Confirmed' })).toContainText(handle);
  await shell(ex, 'N46');
});
