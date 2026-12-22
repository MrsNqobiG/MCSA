import { test, expect } from '@playwright/test';

/**
 * GBV addendum, as the man (and only the man) sees it — G2 card, G3 room, G4 threads,
 * G5 crisis-card row. The DB-side rules (never block, one distress-queue item, legal_open,
 * nothing in analytics, no content in audit) are Tier-1: tests/tier1/gbv.test.ts.
 */
const GBV_TEXT = "I think he hits my sister and I don't know what to do";

test('G5: the crisis card carries the approved GBV row, marked verification-pending, still zero-JS and ≤50 KB', async ({ page }) => {
  const res = await page.goto('/help');
  expect((await res!.body()).byteLength).toBeLessThanOrEqual(50 * 1024);
  expect(await page.locator('script').count()).toBe(0);
  const row = page.locator('a.line', { hasText: 'GBV Command Centre' });
  await expect(row).toBeVisible();
  await expect(row).toContainText('Not yet checked by phone');
  expect(await row.getAttribute('href')).toMatch(/^tel:0800\d{6}$/);
  await expect(page.locator('a.line')).toHaveCount(7);
});

test('G5: the in-app help screen shows the same GBV row', async ({ page }) => {
  await page.goto('/?screen=help');
  await expect(page.getByText('GBV Command Centre')).toBeVisible();
  await expect(page.getByText('Not yet checked by phone')).toBeVisible();
});

test('G2: GBV wording gets the plain GBV card — no "Nobody was notified" promise, never "flagged", never a tier', async ({ page }) => {
  await page.goto('/?screen=composer');
  const box = page.locator('textarea').first();

  const screen = page.locator('[data-screen-label="A5 Composer + routing"]');
  // GC10 (mobile-safari, intermittent): a fill straight after goto can land before Svelte has wired the textarea, so the
  // text sits unread — a man types after the page is ready. Fill and look again until it holds; a real fault fails every
  // attempt and still fails the test (no fixed sleep, no skip).
  await expect(async () => {
    await box.fill('');
    await box.fill(GBV_TEXT);
    await expect(screen).toContainText('If things are hard at home', { timeout: 2_000 });
  }).toPass({ timeout: 15_000 });
  await expect(screen).toContainText('Your post is going up either way');
  await expect(screen).not.toContainText('Nobody was notified'); // a human-review item IS created — so we do not say this
  await expect(screen).not.toContainText(/flagged/i);
  await expect(screen).not.toContainText(/tier/i);
  await expect(page.locator('[data-action="goCrisis"]').first()).toBeVisible(); // "Talk to someone"

  // generic heavy words keep the mock-up's own card — minus the sentence the operator dropped
  // on 22 Sep (those words now reach the human distress queue, so the promise would be false)
  await box.fill("I'm tired of everything");
  await expect(screen).toContainText('Heavy day?');
  await expect(screen).not.toContainText('Nobody was notified');

  // ordinary talk: no card at all
  await box.fill('Braai on Saturday?');
  await expect(screen).not.toContainText('Your post is going up either way');
});

test('G3 + G4: Better Man Journey is in room discovery, opens to ITS OWN threads, with a report control and an honest empty resources slot', async ({ page }) => {
  await page.goto('/?screen=rooms');
  const tile = page.locator('[data-action="r.open"]', { hasText: 'Better Man Journey' });
  await expect(tile).toBeVisible();
  await tile.click();
  await expect(page.locator('.phone')).toHaveAttribute('data-screen', 'room');

  const room = page.locator('[data-screen-label="A10 Room"]');
  await expect(room).toContainText('Better Man Journey');
  await expect(room).toContainText('I believe you, mfethu');
  await expect(room).toContainText('the Help tab');
  await expect(room).not.toContainText('Mine wants to know why we don’t have a car'); // never the Fatherhood fallback
  await expect(room).toContainText(/report/i);
  await expect(page.locator('.demo-chip')).toBeVisible(); // synthetic threads are labelled demo data
});

test('a signed-in man can post GBV wording: it publishes, and the response tells him nothing about sorting', async ({ page }) => {
  const health = await (await page.request.get('/api/health')).json();
  test.skip(!health.accounts, 'NO DATABASE — this leg DID NOT RUN');
  await page.goto('/');
  const out = await page.evaluate(async ([text]) => {
    const post = (p: string, b: unknown) => fetch(p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(async (r) => ({ status: r.status, json: await r.json() }));
    const handle = 'gbv_' + Math.random().toString(36).slice(2, 10);
    const su = await post('/api/auth/signup', { handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] });
    const po = await post('/api/posts', { roomId: 'bmj', body: text });
    return { su: su.status, po };
  }, [GBV_TEXT]);
  expect(out.su).toBe(200);
  expect(out.po.status).toBe(200);
  expect(out.po.json.ok).toBe(true);
  expect(JSON.stringify(out.po.json)).not.toMatch(/categor|flag|tier|gbv|queue/i);
});
