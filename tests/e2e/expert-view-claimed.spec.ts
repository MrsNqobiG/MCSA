import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L306 (found by the WS6 session, 10 Nov): an expert could never read a man's words from the page. The View form (why +
 * View) sat only on UNCLAIMED tickets, where the view action always refuses ("claim the ticket first"), and his claimed
 * tickets had no View form at all. Now the View form is on HIS claimed tickets, and not on tickets he has not claimed.
 * Synthetic words only.
 */
test('he claims a help request, gives his reason, and reads the words; unclaimed tickets offer no View', async ({ browser }) => {
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');

  const words = 'synthetic words for the view test ' + Math.random().toString(36).slice(2, 8);
  const mCtx = await browser.newContext();
  const m = await mCtx.newPage();
  await m.goto('/help');
  const ticketId = await m.evaluate(async (text) => {
    const r = await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', text }) });
    return (await r.json()).ticketId as string;
  }, words);
  await mCtx.close();
  expect(ticketId).toMatch(/^[0-9a-f-]{36}$/);

  // the open queue: Claim, and no View (viewing there could only ever be refused)
  await ex.goto('/expert');
  const open = await findOpenTicket(ex, ticketId); // L320: through the queue's own pages, never "page 1 only"
  await expect(open).toHaveCount(1);
  await expect(open.locator('form[action="?/view"]')).toHaveCount(0);
  await submitForm(ex, open.locator('form[action="?/claim"] button')); // L728

  // his claimed tickets: the reason, then View, then the words
  const mine = ex.locator('li.ticket.mine').filter({ has: ex.locator(`input[name="ticketId"][value="${ticketId}"]`) });
  await expect(mine.first()).toBeVisible();
  await mine.locator('form[action="?/view"] input[name="why"]').fill('first contact: reading what he wrote');
  await mine.locator('form[action="?/view"] button').click();
  await expect(ex.locator('.content')).toContainText(words);
  await expect(ex.locator('#queue-content'), 'said by a screen reader, and in view').toBeFocused();
  await exCtx.close();
});

/** Post the view action as the page's own form does (SvelteKit's action protocol), from the expert's signed-in page. */
async function postView(page: import('@playwright/test').Page, ticketId: string, why: string) {
  return page.evaluate(async ([id, w]) => {
    const fd = new FormData(); fd.set('ticketId', id); fd.set('why', w);
    const r = await fetch('/expert?/view', { method: 'POST', body: fd, headers: { 'x-sveltekit-action': 'true' } });
    const body = await r.json().catch(() => ({}));
    return { type: body.type as string, status: (body.status ?? r.status) as number, text: JSON.stringify(body) };
  }, [ticketId, why] as const);
}

test('the server refuses a verified expert his own words only rule: not his ticket → 403, no reason → 400; reading is logged', async ({ browser }) => {
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  const words = 'synthetic words, not his ticket ' + Math.random().toString(36).slice(2, 8);
  const mCtx = await browser.newContext();
  const m = await mCtx.newPage();
  await m.goto('/help');
  const raise = (text: string) => m.evaluate(async (t) => (await (await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', text: t }) })).json()).ticketId as string, text);
  const unclaimed = await raise(words);
  const mine = await raise('synthetic words, his ticket');
  await mCtx.close();
  await ex.goto('/expert');

  const refused = await postView(ex, unclaimed, 'curious');
  expect(refused.status, 'a ticket he has not claimed').toBe(403);
  expect(refused.text).not.toContain(words);

  // L728: wait for the claim's own page load. waitForLoadState returned at once on the page being left, so the next
  // fetch ran in a document WebKit was tearing down ("Load failed", mobile-safari on 19581e2).
  await submitForm(ex, (await findOpenTicket(ex, mine)).locator('form[action="?/claim"] button'));
  expect((await postView(ex, mine, '   ')).status, 'no reason, no reading').toBe(400);
  expect((await postView(ex, 'not-a-ticket-id', 'reason')).status, 'a malformed id is a 400, not a server error').toBe(400);
  const ok = await postView(ex, mine, 'first contact: reading what he wrote');
  expect(ok.type).toBe('success');

  // the reading is logged (the event and its reason), never the words
  const url = process.env.PG_URL_AUDIT;
  if (url) {
    const name = new URL(url).pathname.slice(1);
    expect(name.includes('test') || (process.env.GITHUB_ACTIONS === 'true' && name === 'mcsa'), 'a throwaway test database').toBe(true);
    const pg = (await import('pg')).default;
    const db = new pg.Client({ connectionString: url });
    await db.connect();
    try {
      const rows = (await db.query(`SELECT meta FROM audit.log WHERE event_type = 'clinical.decrypt' AND meta->>'ticketId' = $1`, [mine])).rows;
      expect(rows.length, 'one clinical.decrypt entry for this reading').toBe(1);
      expect(JSON.stringify(rows[0].meta)).not.toContain('synthetic words');
    } finally { await db.end(); }
  }
  const page = await ex.request.get('/expert');
  expect(page.headers()['cache-control'], 'the page is never kept by the browser').toContain('no-store');
  await exCtx.close();
});
