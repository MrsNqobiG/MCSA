import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { letters } from './made-up';
import { signInAsSyntheticExpert, submitForm, turn } from './targets';

/** F430 (PR-24) — the page of the name and area he shared leads to his tool count, but only if he sent this professional one: each is a yes of its own. Synthetic names only. */
const VP = { ignoreHTTPSErrors: true, reducedMotion: 'reduce' as const, serviceWorkers: 'block' as const, viewport: { width: 320, height: 640 } };
const clean = async (page: Page) => {
  await page.waitForLoadState();
  expect(await page.evaluate(() => document.documentElement.scrollWidth), page.url()).toBeLessThanOrEqual(320);
  expect((await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze()).violations.map((v) => `${v.id}: ${v.nodes[0]?.target}`)).toEqual([]);
};

test('his name and area say when he shared them; his tools show only once he sends them, and go when he stops', async ({ browser, baseURL }) => {
  test.setTimeout(180_000);
  const pc = await browser.newContext({ ...VP, baseURL }), mc = await browser.newContext({ ...VP, baseURL }), pro = await pc.newPage(), m = await mc.newPage();
  const by = await signInAsSyntheticExpert(pro); test.skip(!by || !process.env.PG_URL_OWNER, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }), handle = 'dt_' + letters(), origin = new URL(baseURL!).origin; await db.connect();
  try {
    expect((await mc.request.post('/api/auth/signup', { headers: { origin }, data: { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] } })).ok()).toBeTruthy();
    // a session yesterday puts him in this professional's care; the one to come is the one he shares for
    const book = async (when: string) => (await db.query(`INSERT INTO operational.bookings (member_account_id, expert_account_id, mode, day, time, starts_at, status) SELECT m.id, e.id, 'Text', 'Thu', '10:00', now() + $3::interval, 'confirmed' FROM operational.accounts m, operational.accounts e WHERE m.handle = $1 AND e.handle = $2 RETURNING id`, [handle, by, when])).rows[0].id as string;
    await book('-1 day'); const id = await book('3 days');
    await m.goto(`/bookings/details?id=${id}`); await m.getByLabel('Your real name').fill('Sipho Synthetic'); await m.getByLabel('Your area').fill('Testville'); await m.getByRole('button', { name: 'Share', exact: true }).click(); await expect(m.getByRole('status')).toHaveText(`Shared with ${by}.`);

    const main = pro.locator('main'), tools = pro.getByRole('link', { name: 'See the tools he used' });
    await pro.goto(`/expert/bookings/${id}`); await submitForm(pro, pro.getByRole('button', { name: 'Open what he shared' }));
    await expect(main).toContainText('Sipho Synthetic'); await expect(main).toContainText(/Shared on \d{1,2} \w+ \d{4}/);
    await expect(tools, 'he has sent no tools, and nothing here hints at it').toHaveCount(0); await expect(main).not.toContainText('tool');

    await m.goto('/better-man/tools/grounding/after'); await m.getByRole('button', { name: 'Not really' }).click(); await expect(m.locator('main')).toHaveAttribute('data-kept', 'yes');
    await m.goto('/better-man/share-tools'); await m.getByLabel('Send it to').selectOption({ label: String(by) }); await m.getByRole('checkbox').check(); await m.getByRole('button', { name: 'Send', exact: true }).click(); await expect(m.getByRole('status')).toContainText('Sent.');

    await pro.goto(`/expert/bookings/${id}`); await expect(tools).toBeVisible(); await clean(pro);
    await submitForm(pro, pro.getByRole('button', { name: 'Open what he shared' })); await expect(main).toContainText('Testville'); await turn(pro, 'dark'); await clean(pro);
    await tools.click(); await pro.waitForURL(/\/expert\/tool-use\/.+/); await submitForm(pro, pro.getByRole('button', { name: 'Open what he sent' })); await expect(pro.locator('[data-tool="grounding"]')).toContainText('1 of 12');

    // he stops the tools: the name and area stay, the link goes
    await m.goto('/better-man/share-tools'); await m.getByRole('button', { name: 'Stop sharing my tools' }).click(); await expect(m.getByRole('status')).toContainText('Stopped.');
    await pro.goto(`/expert/bookings/${id}`); await expect(pro.getByRole('button', { name: 'Open what he shared' })).toBeVisible(); await expect(tools).toHaveCount(0);
  } finally { await db.query('DELETE FROM operational.bookings WHERE member_account_id = (SELECT id FROM operational.accounts WHERE handle = $1)', [handle]); await db.end(); await pc.close(); await mc.close(); }
});
