import { test, expect } from '@playwright/test';
import { signInAsSyntheticExpert } from './targets';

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
      return (await fetch('/api/crisis/tickets', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ source: 'help', hint: 'not_safe', consented: true }) })).status;
    }, handle);
    expect(status).toBe(200);
    await mCtx.close();
  };

  const before = await ex.locator('li.ticket:not(.mine)').count();
  await raise();
  await expect(ex.locator('li.ticket:not(.mine)')).toHaveCount(before); // it does not update by itself
  await ex.locator('form.refresh button').click();
  await expect(ex.locator('li.ticket:not(.mine)')).toHaveCount(before + 1);

  await raise(); // the second tap is on a page whose address may already end in "?"
  await ex.locator('form.refresh button').click();
  await expect(ex.locator('li.ticket:not(.mine)')).toHaveCount(before + 2);
  await exCtx.close();
});
