import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1521 to L1523: sending a shoutout and the two rally questions. Sizes, contrast and targets are in fire-together and fire-last; what a press does is in walls and rally. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', now = new Date().toISOString();
const post = (mine: boolean) => ({ id: ID, parentId: null, handle: mine ? 'me' : 'synthetic_sipho', roomId: 'father', roomName: 'Fatherhood', body: 'First weekend with the children on my own.', createdAt: now, edited: false, mine, myRespect: false, mySolidarity: false, mySaved: false, rallyOpen: false, rallyAsk: 'can', maxLength: 2000, replies: 'open', items: [], more: null, counts: null, own: mine ? { rally: { asked: true, answer: 'yes' }, showCounts: false, canEdit: false, editUntil: now, canReopen: false } : null });
async function open(page: Page, url: string) { await page.goto(url); await expect(page.locator('main[data-state="ok"]')).toBeVisible(); await settled(page); }

test('a shoutout: the man and the reason he picks are underlined, and the reason comes off again', async ({ page }) => {
  await page.route('**/api/shoutouts', (r) => r.fulfill({ json: { ok: true, received: [], sent: [], people: ['synthetic_lebo', 'synthetic_sipho'], anyone: false } }));
  await open(page, '/shoutouts/new');
  const him = page.getByRole('button', { name: 'synthetic_lebo' }), why = page.locator('[data-reason]').first();
  await expect(him).toHaveCSS('text-decoration-line', 'none');
  await him.click(); await expect(him).toHaveAttribute('aria-pressed', 'true'); await expect(him).toHaveCSS('text-decoration-line', 'underline'); await expect(page.getByRole('button', { name: 'synthetic_sipho' })).toHaveCSS('text-decoration-line', 'none');
  await why.click(); await expect(why).toHaveCSS('text-decoration-line', 'underline'); await why.click(); await expect(why).toHaveCSS('text-decoration-line', 'none');
});

test('the rally questions: his words lead, going back is a link, and yes and no weigh the same', async ({ page }) => {
  for (const [url, mine] of [['/rally/request?post=' + ID, false], ['/rally/confirm?post=' + ID, true]] as const) { await page.unrouteAll();
    await page.route('**/api/posts/**', (r) => r.fulfill({ json: { ok: true, post: post(mine) } })); await open(page, url);
    expect(await page.locator('.words').evaluate((e) => parseFloat(getComputedStyle(e).fontSize)), url).toBeGreaterThanOrEqual(28);
    const back = page.getByRole('link', { name: /^Back to/ }); await expect(back).toHaveAttribute('href', '/posts/' + ID); expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(48); await expect(back).not.toHaveClass(/lk-btn/); }
  const look = (a: string) => page.locator(`[data-action="mj16.${a}"]`).evaluate((e) => { const c = getComputedStyle(e), b = e.getBoundingClientRect(); return [c.backgroundColor, c.color, c.fontSize, Math.round(b.width), Math.round(b.height)]; });
  expect(await look('yes')).toEqual(await look('no'));
});
