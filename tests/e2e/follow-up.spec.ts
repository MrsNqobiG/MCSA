import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import { signInAsSyntheticExpert, submitForm } from './targets';
import cfg from '../../config/follow-up.v0.json' with { type: 'json' };

/** PR-16, PR-17, HP-10, HP-11: a request nobody took overnight, followed up by a person. At 320 px, axe clean. Synthetic words only. */
async function fits(page: Page, what: string) {
  await page.setViewportSize({ width: 320, height: 640 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}
const clinical = async (sql: string, args: unknown[]) => {
  const c = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await c.connect();
  try { return await c.query(sql, args); } finally { await c.end(); }
};

test('from last night: he is followed up, reads the message under the numbers, and the door stays open', async ({ browser }) => {
  test.skip(!process.env.PG_URL_CLINICAL, 'NO DATABASE — this test DID NOT RUN');
  const [pCtx, hCtx] = [await browser.newContext(), await browser.newContext()], pro = await pCtx.newPage(), he = await hCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(pro)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const handle = 'night' + randomBytes(5).toString('hex');
  await he.goto('/help');
  const id = await he.evaluate(async (h) => {
    const send = (u: string, b: unknown) => fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
    await send('/api/auth/signup', { handle: h, passphrase: 'night spec passphrase', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    return (await (await send('/api/crisis/tickets', { source: 'help', hint: 'not_safe', consented: true, askedNow: true, clientRef: crypto.randomUUID() })).json()).ticketId as string;
  }, handle);
  expect(id).toBeTruthy();
  await clinical(`UPDATE clinical.crisis_tickets SET created_at = now() - interval '30 hours' WHERE id = $1`, [id]);

  await pro.goto('/expert');
  await pro.getByRole('link', { name: /^From last night: \d+$/ }).click();
  await expect(pro.locator('main')).toHaveAttribute('data-screen-code', 'PR-17');
  await expect(pro.locator('main'), 'no name on the list').not.toContainText(handle);
  await fits(pro, 'PR-17');
  await submitForm(pro, pro.locator(`form:has(input[value="${id}"]) button`));
  await expect(pro).toHaveURL(new RegExp(`/expert/care/${id}$`));
  await pro.getByLabel(/^Why do you need to read/).fill('synthetic reason');
  await submitForm(pro, pro.getByRole('button', { name: 'Read the messages' }));
  const box = pro.locator('textarea[name="text"]');
  await expect(box, 'a suggestion he can change; nothing was sent').toHaveValue(cfg.morning);
  expect((await clinical(`SELECT 1 FROM clinical.care_messages WHERE ticket_id = $1`, [id])).rowCount).toBe(0);
  await submitForm(pro, pro.locator('form:has(textarea[name="text"]) button').first());

  await pro.goto(`/expert/care/${id}`);
  const quiet = pro.locator('[data-screen-code="PR-16"]');
  await expect(quiet).toContainText('He has not written yet.');
  if (cfg.gentleAfterHours === null) {
    await expect(quiet).toContainText('switched off until the clinical lead sets the time');
    await expect(quiet.getByRole('button')).toHaveCount(0);
  }
  await fits(pro, 'PR-16');

  // HP-10: the numbers come first, then the message
  await he.goto('/care');
  const msg = he.getByText(cfg.morning), call = he.locator('main a[href^="tel:"]').first();
  await expect(msg).toBeVisible();
  expect((await call.boundingBox())!.y, 'numbers above the message').toBeLessThan((await msg.boundingBox())!.y);
  await fits(he, 'HP-10');
  await expect(he.getByText(cfg.doorOpen)).toHaveCount(0);

  // HP-11: what he sees after the one gentle message (set here by hand: sending it is switched off)
  await clinical(`UPDATE clinical.care_messages SET kind = 'gentle' WHERE ticket_id = $1`, [id]);
  await he.reload();
  await expect(he.locator('[data-screen-code="HP-11"]')).toHaveText(cfg.doorOpen);
  await fits(he, 'HP-11');
  await Promise.all([pCtx.close(), hCtx.close()]);
});
