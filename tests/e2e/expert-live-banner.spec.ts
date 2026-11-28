import { test, expect, type Browser, type Page } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L313 — the expert's live banner (operator 20 Nov: "Both": server push while /expert is open, plus one re-check on
 * return). It must:
 *  - show "A help request is waiting" without reloading his page, and keep what he is typing;
 *  - when the stream fails, say plainly that live updates are paused, keep the button, and NOT retry (no polling, §9);
 *  - when he comes back (focus), re-check once and show the banner if a request arrived meanwhile;
 *  - never be answered by the service worker.
 * The server checks the queue about every 5 s while he watches, so arrivals are waited for up to 20 s.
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
const live = (p: Page) => expect(p.locator(BANNER)).toHaveAttribute('data-state', 'live', { timeout: 15_000 });

test('a request starts waiting: the banner shows while he watches, without a reload, and his half-typed reason survives', async ({ browser }) => {
  const ex = await expertPage(browser);
  test.skip(!ex, 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  // he holds a claimed ticket, so the reason field exists, and he is half-way through typing a reason
  const mine = await aManAsksForHelp(browser);
  await ex!.goto('/expert');
  const row = await findOpenTicket(ex!, mine); // L320: through the queue's own pages
  await row.locator('form[action="?/claim"] button').click();
  await ex!.waitForLoadState('domcontentloaded');
  await live(ex!);
  await expect(ex!.locator(BANNER)).not.toContainText('A help request has arrived'); // live, and nothing new yet
  const why = ex!.locator('li.ticket.mine').filter({ has: ex!.locator(`input[name="ticketId"][value="${mine}"]`) }).locator('input[name="why"]');
  await expect(why).toHaveCount(1);
  await why.fill('half-written reason');
  await ex!.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  await aManAsksForHelp(browser);
  await expect(ex!.locator(BANNER)).toContainText('A help request has arrived', { timeout: 20_000 });
  await expect(ex!.locator(BANNER).getByRole('link', { name: 'Reload the list' })).toBeVisible();
  // operator 23 Nov, "Top of queue": Reload goes to page 1, in the fair order, never a jump to the newest (L321)
  await expect(ex!.locator(BANNER).getByRole('link', { name: 'Reload the list' })).toHaveAttribute('href', '/expert');
  expect(await ex!.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'the page was not reloaded').toBe(true);
  await expect(why).toHaveValue('half-written reason');
  // L322 (gate): "Reload the list" really reloads, to the top of the queue (operator 23 Nov, "Top of queue"): a document
  // GET for /expert with no page, a new document. Without data-sveltekit-reload it would be the L147 fault (mutation-checked).
  const reloaded = ex!.waitForResponse((r) => r.request().resourceType() === 'document' && new URL(r.url()).pathname === '/expert' && r.request().method() === 'GET', { timeout: 30_000 });
  await ex!.locator(BANNER).getByRole('link', { name: 'Reload the list' }).click();
  expect((await reloaded).status()).toBe(200);
  await ex!.waitForLoadState('domcontentloaded');
  expect(new URL(ex!.url()).searchParams.get('page'), 'top of the queue: no page number').toBeNull();
  expect(await ex!.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'a new document').toBeUndefined();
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
  await ex!.unroute('**/expert/stream');
  const reopened = ex!.waitForResponse((r) => new URL(r.url()).pathname === '/expert/stream');
  await ex!.evaluate(() => window.dispatchEvent(new Event('focus')));
  expect((await reopened).status()).toBe(200);
  await expect(ex!.locator(BANNER)).toContainText('A help request has arrived', { timeout: 10_000 }); // from hello alone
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
