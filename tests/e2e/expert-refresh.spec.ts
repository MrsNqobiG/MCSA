import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';
import { findOpenTicket, openTotal } from './expert-queue';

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

  // L320: the queue is paged (L301) and CI's database holds many open tickets, so the rows on page 1 need not change.
  // G27: the count cannot be the proof either. It is a live queue's: expert-queue-paging closes its 55 tickets while
  // this spec runs, so it can fall (64 to 10 in CI). The fault this guards (L147: the tap fetched nothing) sends no
  // page request at all, so the proof is a fresh /expert document from the server, and then the new ticket by its id.
  const tap = async () => {
    const fresh = ex.waitForResponse((r) => r.request().resourceType() === 'document' && new URL(r.url()).pathname === '/expert', { timeout: 15_000 });
    await ex.locator('form.refresh button').click();
    expect((await fresh).status(), 'the tap loaded the queue again').toBe(200);
    await expect(ex.locator('.status-line')).toBeVisible();
  };
  const before = await openTotal(ex);
  const first = await raise();
  expect(await openTotal(ex), 'it does not update by itself').toBe(before);
  await tap();
  await findOpenTicket(ex, first);

  const second = await raise(); // the second tap is on a page whose address already carries "?page=" or ends in "?"
  await tap();
  await findOpenTicket(ex, second);
  await exCtx.close();
});
