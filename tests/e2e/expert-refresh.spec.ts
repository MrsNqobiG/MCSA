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

  // L320 (rewritten after the L320 quality gate, L321): the queue is paged (L301), CI's database holds hundreds of open
  // tickets, and other specs claim tickets at the same time, so no count on this page is this spec's own. What this spec
  // owns: (1) the page does not reload by itself while he watches (a window marker survives past a stream ping); (2) the
  // TAP fetches the list again — a document request for /expert, which the L147 fault never makes (mutation-checked);
  // (3) the new ticket is then reachable by its id, walked on a SEPARATE tab so his page keeps its own address; and (4)
  // the second tap is made from an address that already ends in "?" (the L147 same-address case), checked, not assumed.
  const tap = async () => {
    // L322 (gate): exactly a DOCUMENT request for /expert, not __data.json or any other /expert path
    const fetched = ex.waitForResponse((r) => r.request().resourceType() === 'document' && new URL(r.url()).pathname === '/expert' && r.request().method() === 'GET', { timeout: 30_000 });
    await ex.locator('form.refresh button').click();
    expect((await fetched).status(), 'the tap fetched the list again').toBe(200);
    await ex.waitForURL(/\/expert\?$/, { waitUntil: 'domcontentloaded' });
    expect(await ex.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'his page is a new document after the tap').toBeUndefined();
    await expect(ex.locator('form.refresh button')).toBeVisible();
    await ex.waitForTimeout(500); // hydrated again
  };
  const walker = await exCtx.newPage(); // same signed-in expert, another tab: walking pages never moves his page
  const reachable = async (id: string) => { await walker.goto('/expert'); await findOpenTicket(walker, id); };

  expect(new URL(ex.url()).search, 'the first tap starts from /expert itself').toBe('');
  await ex.evaluate(() => { (window as unknown as { __same: boolean }).__same = true; });
  // L322 (gate): nor does it fetch the list again by itself inside the page (invalidateAll, a client goto): only the
  // stream may be asked for while he watches
  const selfFetches: string[] = [];
  const onReq = (r: import('@playwright/test').Request) => { const u = new URL(r.url()); if (u.pathname.startsWith('/expert') && u.pathname !== '/expert/stream') selfFetches.push(u.pathname + u.search); };
  ex.on('request', onReq);
  const first = await raise();
  await ex.waitForTimeout(6000); // past one stream ping (~5 s): a page that reloads itself would lose the marker
  ex.off('request', onReq);
  expect(await ex.evaluate(() => (window as unknown as { __same?: boolean }).__same), 'it does not reload by itself').toBe(true);
  expect(selfFetches, 'it does not fetch the list by itself').toEqual([]);
  await tap();
  await reachable(first);

  const second = await raise();
  expect(ex.url().endsWith('/expert?'), 'the second tap is from an address that already ends in "?" (L147)').toBe(true);
  await tap();
  await reachable(second);
  await exCtx.close();
});
