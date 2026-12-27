import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import { signInAsSyntheticExpert } from './targets';

/** F301: "Held, and no answer yet" on the crisis desk. 320 px, large text, no JavaScript needed to open it. The desk has no dark look of its own yet: with dark chosen it must stay readable as it is. Synthetic requests only. */
const LIST = '[data-held-waiting]';
const clinical = async (sql: string, args: unknown[] = []) => { const c = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL }); await c.connect(); try { return await c.query(sql, args); } finally { await c.end(); } };
async function fits(page: Page, what: string) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${what}: no sideways scroll`).toBe(true);
  const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
  expect(axe.violations.map((v) => `${what}: ${v.id} ${v.nodes[0]?.target}`)).toEqual([]);
}

test('the desk shows how long a held man has waited, urgency and time only, at 320 px, with large text, whichever theme is chosen', async ({ page }, info) => {
  test.skip(!process.env.PG_URL_CLINICAL, 'NO DATABASE — this test DID NOT RUN');
  test.skip(!(await signInAsSyntheticExpert(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const ids = [randomUUID(), randomUUID(), randomUUID()], pro = randomUUID(), about = 'synthetic ' + randomBytes(5).toString('hex');
  try {
    for (const [i, [tier, hours]] of ([[2, 700], [null, 600], [1, 500]] as const).entries()) await clinical(`INSERT INTO clinical.crisis_tickets (id, source, severity_tier, status, claimed_by, claimed_at, lease_until, created_at) VALUES ($1, 'help', $2, 'claimed', $3, now() - make_interval(hours => $4), now() + interval '1 hour', now() - interval '40 days')`, [ids[i], tier, pro, hours]);
    await clinical(`INSERT INTO clinical.ticket_events (ticket_id, kind, meta) VALUES ($1, 'progress', $2)`, [ids[1], JSON.stringify({ kind: 'still_with_him', about })]);
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto('/expert');
    const list = page.locator(LIST);
    await expect(list.locator('summary')).toHaveText(/^Held, and no answer yet: \d+, the longest from 29 days ago$/);
    await expect(list.locator('ol')).toBeHidden();
    await list.locator('summary').click();
    const rows = list.locator('li');
    await expect(rows.nth(0)).toHaveText('Tier 2: taken 29 days ago, no answer since.');
    await expect(rows.nth(1)).toHaveText('Unassessed: taken 25 days ago, no answer since. “Still with him” recorded less than a minute ago.');
    await expect(rows.nth(2)).toHaveText('Tier 1: taken 20 days ago, no answer since.');
    const html = await page.content(); for (const no of [pro, about, ...ids]) expect(html, 'nothing about who, in what the server sent').not.toContain(no);
    for (const theme of ['light', 'dark'] as const) for (const size of ['100%', '200%']) {
      await page.evaluate(([t, s]) => { document.documentElement.toggleAttribute('data-theme', false); if (t === 'dark') document.documentElement.setAttribute('data-theme', 'dark'); document.documentElement.style.fontSize = s; }, [theme, size]);
      if (size === '200%') expect(await list.locator('li').first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), 'the text grows with his setting').toBeGreaterThanOrEqual(30);
      await fits(page, `${theme}, text ${size}`);
      if (process.env.SHOTS) { await list.scrollIntoViewIfNeeded(); await list.screenshot({ path: `${process.env.SHOTS}/held-${info.project.name}-${theme}-${size.replace('%', '')}.png` }); }
    }
  } finally { await clinical(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [ids]); }
});

test('no JavaScript: the list opens all the same', async ({ browser, page }) => {
  test.skip(!(await signInAsSyntheticExpert(page)), 'no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  await ctx.addCookies(await page.context().cookies()); const p = await ctx.newPage();
  await p.goto('/expert'); await p.locator(`${LIST} summary`).click();
  await expect(p.locator(LIST)).toContainText('Longest wait first.'); await ctx.close();
});
