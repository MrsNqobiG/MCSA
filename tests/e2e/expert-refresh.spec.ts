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
  await ex.waitForTimeout(500); // hydrated: the fault exists only once the client router is running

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

  // L320: the queue is paged (L301), so the new ticket is found through the page's own "Next" links.
  // L724: the fault this guards (L147: the tap fetched nothing) is checked DIRECTLY: the tap must ask the server for the
  // queue again (a GET for /expert, page or data). The open-ticket count is NOT compared: it is the whole live queue's,
  // and expert-queue-paging raises and then closes 55 tickets in parallel, which moved it from 64 to 10 under this spec
  // (mobile-chrome, PR #4 CI). "Reachable by id" still proves the new ticket is on the refreshed queue.
  const tap = async () => {
    const asked = ex.waitForRequest((r) => r.method() === 'GET' && new URL(r.url()).pathname.startsWith('/expert'), { timeout: 10_000 });
    await ex.locator('form.refresh button').click();
    await asked;
    await ex.waitForLoadState('domcontentloaded');
  };
  const first = await raise();
  await tap();
  await findOpenTicket(ex, first);

  const second = await raise(); // the second tap is on a page whose address already carries "?page=" or ends in "?"
  await tap();
  await findOpenTicket(ex, second);
  await exCtx.close();
});
