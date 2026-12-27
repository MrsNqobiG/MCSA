import { test, expect, type Browser, type Page } from '@playwright/test';
import pg from 'pg';
import { signInAsSyntheticExpert, submitForm } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L313 — the expert's live banner (operator 20 Nov: "Both": server push while /expert is open, plus one re-check on
 * return). It must:
 *  - show "A help request is waiting" without reloading his page, and keep what he is typing;
 *  - when the stream fails, say plainly that live updates are paused, keep the button, and NOT retry (no polling, §9);
 *  - when he comes back (focus), re-check once and show the banner if a request arrived meanwhile;
 *  - never be answered by the service worker.
 * The server checks the queue about every 5 s while he watches, so arrivals are waited for up to 20 s.
 * L965: other spec files run beside this one on the same database, and a request they send is a real one: the banner is
 * then right. So a check that needs a quiet queue loads the list again when somebody else's request came in between.
 */
const BANNER = '[data-host="live-banner"]';

async function expertPage(browser: Browser): Promise<Page | null> {
  const ex = await (await browser.newContext()).newPage();
  return (await signInAsSyntheticExpert(ex)) ? ex : null;
}
async function aManAsksForHelp(browser: Browser): Promise<string> {
  const ctx = await browser.newContext();
  const m = await ctx.newPage();
  await m.goto('/help');
  const r = await m.evaluate(async () => {
    const res = await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe' }) });
    return { status: res.status, id: (await res.json()).ticketId as string };
  });
  await ctx.close();
  expect(r.status).toBe(200);
  return r.id;
}
const ARRIVED = 'A help request has arrived';
/** When a request last entered the queue, whoever sent it and whatever became of it since. Read-only; null: no database here to ask. */
async function lastEntered(): Promise<number | null> {
  if (!process.env.PG_URL_CLINICAL) return null;
  const db = new pg.Client({ connectionString: process.env.PG_URL_CLINICAL });
  await db.connect();
  try { return Number((await db.query('SELECT extract(epoch FROM max(COALESCE(round_started_at, created_at))) * 1000 AS at FROM clinical.crisis_tickets')).rows[0].at ?? 0); }
  finally { await db.end(); }
}
const live = (p: Page) => expect(p.locator(BANNER)).toHaveAttribute('data-state', 'live', { timeout: 15_000 });

test('a request starts waiting: the banner shows while he watches, without a reload, and his half-typed reason survives', async ({ browser }) => {
  const ex = await expertPage(browser);
  test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  // he holds a claimed ticket, so the reason field exists, and he is half-way through typing a reason
  const mine = await aManAsksForHelp(browser);
  await ex!.goto('/expert');
  const row = await findOpenTicket(ex!, mine); // L320: through the queue's own pages
  const why = ex!.locator('li.ticket.mine').filter({ has: ex!.locator(`input[name="ticketId"][value="${mine}"]`) }).locator('input[name="why"]');
  // L965: somebody else's request, between the list and its first live update, on every run and not once in a while
  // The first page's own stream must be open before the hold is set: in WebKit it was still opening, and spent the hold.
  await live(ex!);
  await ex!.evaluate(() => { (window as unknown as { __first: boolean }).__first = true; });
  const heldOn: string[] = [];
  await ex!.route('**/expert/stream', async (r) => {
    heldOn.push(await ex!.evaluate(() => ('__first' in window ? 'the first page' : 'the claimed page')).catch(() => 'a page that was going away'));
    await aManAsksForHelp(browser);
    await r.continue();
  }, { times: 1 });
  let since = await lastEntered();
  await submitForm(ex!, row.locator('form[action="?/claim"] button')); // L728: wait for the claim's own page load
  for (let list = 1; ; list++) {
    await live(ex!);
    expect(heldOn, 'the hold is spent once, on the claimed page').toEqual(['the claimed page']);
    await expect(why).toHaveCount(1);
    await why.fill('half-written reason');
    if (list === 1) await expect(ex!.locator(BANNER), 'it speaks for the one that came in between').toContainText(ARRIVED);
    else if (!(await ex!.locator(BANNER).innerText()).includes(ARRIVED)) break; // live, and nothing new yet
    const now = await lastEntered();
    if (now !== null) expect(now, 'the banner spoke, so a request really came in since the list was loaded').toBeGreaterThan(since!);
    expect(list, 'the banner is quiet for a list with nothing new').toBeLessThan(6);
    since = now;
    await ex!.goto('/expert');
  }
  await ex!.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await aManAsksForHelp(browser);
  await expect(ex!.locator(BANNER)).toContainText(ARRIVED, { timeout: 20_000 });
  await expect(ex!.locator(BANNER).getByRole('link', { name: 'Reload the list' })).toBeVisible();
  expect(await ex!.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'the page was not reloaded').toBe(true);
  await expect(why).toHaveValue('half-written reason');
  await ex!.context().close();
});

test('the stream fails: "paused" is said plainly, the button stays, and nothing retries', async ({ browser }) => {
  const ex = await expertPage(browser);
  test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  let attempts = 0;
  await ex!.route('**/expert/stream', (r) => { attempts++; return r.abort('internetdisconnected'); });
  await ex!.goto('/expert');
  await expect(ex!.locator(BANNER)).toContainText('Live updates are paused');
  await expect(ex!.locator(BANNER)).toHaveAttribute('data-state', 'paused');
  await expect(ex!.getByRole('button', { name: 'Check for new tickets' })).toBeVisible();
  const after = attempts;
  await ex!.waitForTimeout(6000); // EventSource would retry within ~3 s if it were left to
  expect(attempts, 'no automatic retry: no polling loop').toBe(after);
  await ex!.context().close();
});

test('he comes back to the tab: one re-check shows a request that started waiting while the stream was down', async ({ browser }) => {
  const ex = await expertPage(browser);
  test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await ex!.route('**/expert/stream', (r) => r.abort('internetdisconnected'));
  await ex!.goto('/expert');
  await expect(ex!.locator(BANNER)).toContainText('Live updates are paused');
  await aManAsksForHelp(browser); // lands while he has no stream
  await expect(ex!.locator(BANNER), 'nothing is said before he comes back').not.toContainText(ARRIVED); // whoever sends: he has no stream
  await ex!.unroute('**/expert/stream');
  const reopened = ex!.waitForResponse((r) => new URL(r.url()).pathname === '/expert/stream');
  await ex!.evaluate(() => window.dispatchEvent(new Event('focus')));
  expect((await reopened).status()).toBe(200);
  await expect(ex!.locator(BANNER)).toContainText(ARRIVED, { timeout: 10_000 }); // from hello alone
  await expect(ex!.locator(BANNER)).not.toContainText('Live updates are paused');
  await ex!.context().close();
});

test.describe('with the service worker on', () => {
  test.use({ serviceWorkers: 'allow' });
  test('the stream is never answered by the service worker', async ({ browser }) => {
    const ex = await expertPage(browser);
    test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
    await ex!.goto('/?screen=home'); // let the worker install and take the origin
    await ex!.evaluate(async () => { try { await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(r, 8000))]); } catch { /* none */ } });
    const opened = ex!.waitForResponse((r) => new URL(r.url()).pathname === '/expert/stream');
    await ex!.goto('/expert');
    const res = await opened;
    expect(res.status()).toBe(200);
    expect(res.fromServiceWorker()).toBe(false);
    await ex!.context().close();
  });
});

test('the list could not load: the banner never says "since this list was loaded"; one that comes while he watches is new', async ({ browser }) => {
  const ex = await expertPage(browser);
  test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await aManAsksForHelp(browser); // so somebody is waiting
  // the page as the server sends it when the list's read fails: no list, nobody counted
  await ex!.route('**/expert', async (r) => {
    const res = await r.fetch(), html = await res.text();
    const failed = html.replace(/queueFailed:false/, 'queueFailed:true').replace(/mark:\{open:\d+,latest:("[^"]*"|null)\}/, 'mark:{open:0,latest:null}');
    expect(failed, 'the page data was found and changed').not.toBe(html);
    await r.fulfill({ response: res, body: failed });
  });
  await ex!.goto('/expert');
  const banner = ex!.locator(BANNER);
  await expect(banner).toContainText('Help requests are waiting.', { timeout: 15_000 });
  await expect(banner).not.toContainText('since this list was loaded');
  await aManAsksForHelp(browser);
  await expect(banner).toContainText('A new help request has arrived.', { timeout: 20_000 });
  await ex!.context().close();
});
