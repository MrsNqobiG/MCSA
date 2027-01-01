import { test, expect, type Page } from '@playwright/test';
import pg from 'pg';
import { NUMBERS } from './lines';

/** F903: six tries, and MCSA's answer never reaches the phone. He looks away and comes back, or presses again. The page's clock is in the test's hands. */
test.use({ serviceWorkers: 'block' });
const TICKET = '/api/crisis/tickets';
const STATUS = '[data-host="ticket-status"]';
const count = async (ref?: string) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query('SELECT count(*)::int n FROM clinical.crisis_tickets WHERE client_ref = $1', [ref])).rows[0].n as number; } finally { await c.end(); } };

async function joinWithCrisisConsent(page: Page) {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const ok = await page.evaluate(async () => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: 'fr_' + Math.random().toString(36).slice(2, 9), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status);
  expect(ok).toBe(200);
}
async function openCrisis(page: Page) {
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=crisis')]);
  await page.waitForTimeout(300);
}
/**
 * Move the page's clock forward in 1 s steps with a short real pause between them, so a real request in flight
 * finishes in a second or two of page time — as it would — instead of a single jump carrying it past its own 12 s
 * timeout (found by a diagnostic run: a 10 s jump made the phone abort an attempt the server was answering).
 */
async function advance(page: Page, seconds: number, until?: () => boolean) {
  for (let i = 0; i < seconds; i++) {
    if (until?.()) return;
    await page.clock.runFor(1_000);
    await page.waitForTimeout(25);
  }
}
const ticketPosts = (page: Page) => {
  const bodies: { clientRef?: string }[] = [];
  page.on('request', (r) => { if (r.method() === 'POST' && new URL(r.url()).pathname === TICKET) bodies.push(JSON.parse(r.postData() ?? '{}')); });
  return bodies;
};

/** MCSA gets every try, the phone hears of none */
async function spent(page: Page) {
  await page.clock.install(); await joinWithCrisisConsent(page); await openCrisis(page); let n = 0;
  await page.route('**' + TICKET, async (route) => { n++; await page.request.post(route.request().url(), { headers: { origin: new URL(page.url()).origin }, data: route.request().postDataJSON() }); });
  const bodies = ticketPosts(page) as { clientRef?: string; nextRef?: string }[]; await page.locator('[data-action="crisisNotSafe"]').click(); await advance(page, 480, () => n >= 6); await advance(page, 14);
  expect(n).toBe(6); await expect(page.locator(STATUS)).toContainText('not sent yet'); expect(await count(bodies[0].clientRef)).toBe(1);
  await page.unroute('**' + TICKET); return bodies;
}
const db = async (sql: string, ...v: unknown[]) => { const c = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await c.connect(); try { return (await c.query(sql, v)).rows; } finally { await c.end(); } };

test('he looks away and comes back: he reads that it was sent, and it is one request', async ({ page }) => {
  test.setTimeout(120_000); const bodies = await spent(page);
  const look = (to: string) => page.evaluate((to) => { Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => to }); document.dispatchEvent(new Event('visibilitychange')); }, to);
  await look('hidden'); await page.waitForTimeout(300); expect(bodies, 'nothing goes as he leaves').toHaveLength(6);
  await look('visible'); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 10_000 }); await expect(page.locator(NUMBERS).first()).toBeVisible();
  await advance(page, 30); expect(bodies).toHaveLength(7); expect(new Set(bodies.map((b) => b.clientRef)).size).toBe(1); expect(await count(bodies[0].clientRef)).toBe(1);
});

for (const closed of [false, true]) test(`he presses again, and the team ${closed ? 'has closed the first one: a new request with a new alert' : 'still has the first one: it stays one request'}`, async ({ page }) => {
  test.setTimeout(120_000); const bodies = await spent(page), first = bodies[0].clientRef;
  if (closed) await db(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE client_ref = $1`, first);
  await page.locator('.phone [data-action="back"]').first().click(); await page.locator('[data-action="crisisNotSafe"]').first().click();
  await expect(page.locator(NUMBERS).first()).toBeVisible(); await expect(page.locator(STATUS)).toContainText('Sent to the on-call team', { timeout: 10_000 });
  await advance(page, 20); const next = bodies.at(-1)!.nextRef; expect(bodies).toHaveLength(7); expect(bodies.at(-1)!.clientRef).toBe(first);
  expect(await db(`SELECT client_ref, status, severity_tier, (SELECT count(*)::int FROM clinical.ticket_events e WHERE e.ticket_id = t.id AND e.kind = 'broadcast') alerts FROM clinical.crisis_tickets t WHERE client_ref = ANY($1::uuid[]) ORDER BY created_at`, [first, next]))
    .toEqual(closed ? [{ client_ref: first, status: 'closed', severity_tier: 1, alerts: 1 }, { client_ref: next, status: 'broadcast', severity_tier: 1, alerts: 1 }] : [{ client_ref: first, status: 'broadcast', severity_tier: 1, alerts: 1 }]);
});
