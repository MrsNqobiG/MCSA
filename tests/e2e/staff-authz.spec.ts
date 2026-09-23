import { test, expect } from '@playwright/test';

/**
 * M3.0 — through the real server: an account created with role 'expert' (pending) cannot reach
 * the Tier-1 claim view, cannot claim, and cannot open the distress queue; it is sent to the
 * design's E3 wall instead. Synthetic account; nothing clinical is created.
 */
test('a pending expert is walled off from every staff surface', async ({ page, request, context }) => {
  const handle = 'pend_' + Math.random().toString(36).slice(2, 10);
  await page.goto('/help');
  const status = await page.evaluate(async (h) => {
    const r = await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'expert', acks: [true, true, true], consents: [true, true, false, false] }) });
    return r.status;
  }, handle);
  expect(status).toBe(200);

  // the claim view redirects to the wall — no ticket list, no Claim button
  const res = await page.goto('/expert');
  expect(page.url()).toContain('screen=pro3');
  expect(res?.status()).toBe(200);
  await expect(page.getByRole('button', { name: /^Claim/ })).toHaveCount(0);

  // the actions refuse outright
  const cookies = (await context.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
  const origin = new URL(page.url()).origin;
  const claim = await request.post('/expert?/claim', { headers: { cookie: cookies, origin }, form: { ticketId: '00000000-0000-0000-0000-000000000000' } });
  expect(claim.status()).toBe(403);
  const view = await request.post('/expert?/view', { headers: { cookie: cookies, origin }, form: { ticketId: '00000000-0000-0000-0000-000000000000', why: 'test' } });
  expect(view.status()).toBe(403);

  // the distress queue and the enforcement queue refuse
  const review = await request.get('/review?why=test', { headers: { cookie: cookies } });
  expect(review.status()).toBe(403);
  const moderate = await request.get('/moderate?why=test', { headers: { cookie: cookies } });
  expect(moderate.status()).toBe(403);

  // and the help route is still one link away on the wall
  await expect(page.locator('a[href="/help"]').first()).toBeAttached();
});
