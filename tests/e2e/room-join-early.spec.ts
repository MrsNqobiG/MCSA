import { test, expect } from '@playwright/test';

/** F25: on a slow phone he taps Join before the server has said who he is. The tap must count, and a join that did not go must say so. Needs the database. */
test.use({ serviceWorkers: 'block', viewport: { width: 320, height: 700 } });
test('Join tapped early counts once he is known; when it does not go he is told', async ({ page }) => {
  await page.goto('/');
  await page.evaluate(async (handle) => { await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) }); }, 'je_' + Math.random().toString(36).slice(2, 10));
  let known = () => {}; const held = new Promise<void>((ok) => { known = ok; });
  await page.route('**/api/me', async (r) => { await held; await r.continue(); });
  await Promise.all([page.waitForRequest('**/api/me'), page.goto('/?screen=room&room=money', { waitUntil: 'commit' })]); // the page is awake and has asked
  await page.locator('[data-action="joinRoom"]').click();
  known();
  await expect(page.getByRole('link', { name: "You're in. Read the rules of this Fireside" })).toBeVisible();
  await expect(page.locator('[data-host-screen]')).toHaveCount(0); // no "sign in first" to a man who is signed in

  await page.goto('/?screen=room&room=faith');
  await expect(page.locator('.demo-chip')).toHaveCount(0); // now the page knows him
  await page.route('**/api/rooms/join', (r) => r.abort());
  await page.locator('[data-action="joinRoom"]').click();
  await expect(page.locator('[data-host-screen="queued"]')).toContainText('Not joined.');
});
