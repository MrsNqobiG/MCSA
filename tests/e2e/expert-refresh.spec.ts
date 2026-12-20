import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';
import { findOpenTicket } from './expert-queue';

/**
 * L147 — found by the spoken-path rehearsal (L145): "Check for new tickets" did nothing with JavaScript on. SvelteKit
 * handled the GET form inside the page, and the address had not changed, so the list was never fetched again. Every
 * other test reloaded the page, so none met it. The claim view does not update by itself, so this button is how an
 * on-call expert sees that a man is waiting.
 */
test('an on-call expert taps Check for new tickets and the waiting ticket appears, with no reload by hand, twice in a row', async ({ browser }) => {
  const exCtx = await browser.newContext();
  const ex = await exCtx.newPage();
  test.skip(!(await signInAsSyntheticExpert(ex)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  await ex.goto('/expert');
  await expect(ex.locator('form.refresh button')).toBeVisible();
  // corrector B (20 Dec): was a fixed 500 ms sleep. The fault exists only once the client router is running, i.e. once
  // the page's code has loaded and run: wait for the network to go quiet after the load instead of guessing a time.
  await ex.waitForLoadState('networkidle');

  const raise = async () => {
    const mCtx = await browser.newContext();
    const m = await mCtx.newPage();
    await m.goto('/help');
    const handle = 'er_' + Math.random().toString(36).slice(2, 10);
    const status = await m.evaluate(async (h) => {
      const su = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) });
      if (su.status !== 200) return su.status;
      const r = await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true }) });
      return r.status === 200 ? ((await r.json()).ticketId as string) : r.status;
    }, handle);
    expect(status, 'sign-up and help request answered 200').toMatch(/^[0-9a-f-]{36}$/);
    await mCtx.close();
    return status as string;
  };

  // L320: the queue is paged (L301), and CI's database holds hundreds of open tickets, so the rows on page 1 do not
  // change when one more arrives. Corrector B (20 Dec, note 3 of review/corrections-crisis-build.md): the count line
  // was the oracle, but it is a LIVE queue's — another spec closing its own tickets mid-test took it from 21 to 10 and
  // failed this case with nothing wrong. The fault this guards (L147: the tap fetched nothing) is now caught directly:
  // the tap must fetch the expert queue from the server again (a new document, or SvelteKit's data request for
  // /expert), and the new ticket must then be reachable by its id. Neither depends on what other specs do.
  const tapFetches = async () => {
    const fetched = ex.waitForResponse((r) => {
      const u = new URL(r.url());
      return r.request().method() === 'GET' && (u.pathname === '/expert' || u.pathname === '/expert/__data.json') && r.status() === 200;
    }, { timeout: 15_000 });
    await ex.locator('form.refresh button').click();
    await fetched;
    await ex.waitForLoadState('domcontentloaded');
  };

  const before = (await ex.locator('.status-line').textContent()) ?? '';
  const first = await raise();
  expect((await ex.locator('.status-line').textContent()) ?? '', 'it does not update by itself').toBe(before);
  await tapFetches();
  await findOpenTicket(ex, first);

  // the second tap is on a page whose address already carries "?page=" or ends in "?"
  const second = await raise();
  await tapFetches();
  await findOpenTicket(ex, second);
  await exCtx.close();
});
