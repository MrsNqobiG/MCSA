import { test, expect } from '@playwright/test';

/**
 * L150 — "Describe your avatar" replaces the builder (operator: 19 Oct, 31 Oct, 8 Nov). Pre-made pictures, labelled.
 * What he types never leaves the phone; the picture he picks follows him across a reload; help stays reachable.
 */
test('he describes himself, picks a picture, and it is saved; his words never leave the phone', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this test DID NOT RUN');
  await page.goto('/');
  const su = await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'av_' + Math.random().toString(36).slice(2, 10));
  expect(su).toBe(200);
  const SECRET = 'dreadlocks zzsecretzz';
  const bodies: string[] = [];
  page.on('request', (r) => { bodies.push(r.url() + ' ' + (r.postData() ?? '')); });
  await page.goto('/?screen=avatar');
  const panel = page.locator('[data-host-screen="describe"]');
  await expect(panel).toBeVisible();
  await expect(panel.getByRole('heading', { level: 1 })).toHaveText('Describe your avatar');
  await expect(panel).toContainText('pre-made'); // never presented as generated
  await expect(page.locator('.help-badge')).toBeVisible();
  await expect(page.locator('[data-screen-label^="A3"]')).toBeHidden(); // the builder is gone, for eyes and screen readers
  await panel.getByLabel('What does he look like?').fill(SECRET);
  await panel.getByRole('button', { name: 'Find my avatar' }).click();
  const choices = panel.getByRole('radio');
  await expect(choices).toHaveCount(3);
  await expect(choices.first()).toHaveAccessibleName(/dreadlocks/i);
  await choices.first().check();
  const saved = page.waitForResponse((r) => r.url().endsWith('/api/profile/avatar'));
  await panel.getByRole('button', { name: "That's me" }).click();
  expect((await saved).status()).toBe(200);
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
  expect(bodies.join('\n')).not.toContain('zzsecretzz');
  expect((await (await page.request.get('/api/me')).json()).avatarRecipe['6']).toBe(5);
  await page.goto('/?screen=profile');
  await expect(page.locator('img[src*="avatars/a5.png"]').first()).toBeVisible(); // it follows him after a reload
  await page.goto('/?screen=avatar');
  await page.locator('[data-host-screen="describe"] [data-action="goHome"]').click(); // Skip still works
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'home');
});
