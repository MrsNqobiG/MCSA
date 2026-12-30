import { test, expect, type Page } from '@playwright/test';
import { settled } from './targets';

/** L1531 to L1535: a Fireside's rules, finding one, the picks for a crew, and changing or deleting a post. Sizes, contrast and targets are in fire-together, fire-crew-pages and fire-posts; what a press does is in own-post, crews and fireside-weekly. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', RULES = ['What is said here stays here.', 'One man speaks at a time, and nobody fixes him.', 'No selling.'];
const post = (canEdit: boolean) => ({ id: ID, parentId: null, roomId: 'father', roomName: 'Fatherhood', handle: 'synthetic_me', mine: true, body: 'First weekend with the children on my own.', createdAt: new Date().toISOString(), edited: false, maxLength: 2000, rallyOpen: false, own: { canEdit, editUntil: new Date(Date.now() + 6e5).toISOString() }, items: [], more: null });
async function open(page: Page, url: string, canEdit = true) {
  await page.unrouteAll();
  await page.route('**/api/rooms/fs-a/about', (r) => r.fulfill({ json: { ok: true, name: 'Synthetic Fireside', heldBy: 'synthetic_mod', own: true, rules: RULES, house: RULES, pins: [], weekly: null } }));
  await page.route(new RegExp('/api/posts/' + ID), (r) => r.fulfill({ json: { ok: true, post: post(canEdit) } }));
  await page.goto(url); await expect(page.locator('main h1')).toBeVisible(); await settled(page);
}
const size = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));

test('a Fireside\'s rules are set large and keep their numbers', async ({ page }) => {
  await open(page, '/firesides/rules?room=fs-a');
  await expect(page.locator('ol > li')).toHaveCount(6); expect(await size(page, 'ol > li')).toBeGreaterThanOrEqual(22);
  await expect(page.locator('ol').first()).toHaveCSS('list-style-type', 'decimal');
});

test('a crew: one pick in each group is underlined, and a province comes off again', async ({ page }) => {
  for (const url of ['/crews/join', '/crews/start']) { await open(page, url);
    const theme = page.getByRole('group', { name: 'Theme' }).getByRole('button'), place = page.getByRole('group', { name: /^Province/ }).getByRole('button').first();
    await theme.nth(0).click(); await expect(theme.nth(0)).toHaveCSS('text-decoration-line', 'underline');
    await theme.nth(1).click(); await expect(theme.nth(1)).toHaveCSS('text-decoration-line', 'underline'); await expect(theme.nth(0)).toHaveCSS('text-decoration-line', 'none');
    await place.click(); await expect(place).toHaveCSS('text-decoration-line', 'underline'); await place.click(); await expect(place).toHaveCSS('text-decoration-line', 'none'); }
});

test('his own words, and the reason he can no longer change them, are set large', async ({ page }) => {
  await open(page, `/posts/${ID}/delete`); await expect(page.locator('blockquote')).toBeVisible(); expect(await size(page, 'blockquote')).toBeGreaterThanOrEqual(23);
  await expect(page.getByRole('link', { name: /^Keep my/ })).toBeVisible();
  await open(page, `/posts/${ID}/edit`, false); await expect(page.locator('main > p[role="status"]')).toBeVisible(); expect(await size(page, 'main > p[role="status"]')).toBeGreaterThanOrEqual(23);
});

test('Find a Fireside: leaving and reporting are links he can still hit, and joining is the filled button', async ({ page }) => {
  await page.route('**/api/firesides', (r) => r.fulfill({ json: { ok: true, firesides: ['a', 'b'].map((k) => ({ id: `fs-${k}`, name: `Synthetic Fireside ${k}`, desc: 'A synthetic Fireside for a test.', rules: RULES, welcome: 'Howzit.' })), mine: ['fs-a'] } }));
  await page.route('**/api/rooms/fs-a/posts', (r) => r.fulfill({ json: { ok: true, posts: [{ id: 'p1', handle: 'synthetic_sipho', mine: false, body: 'Synthetic howzit.', createdAt: new Date().toISOString() }] } }));
  await page.goto('/firesides'); await page.getByRole('button', { name: 'Open the conversation' }).click();
  for (const name of ['Leave this Fireside', 'Report this post']) { const b = page.getByRole('button', { name }); await expect(b).toHaveCSS('text-decoration-line', 'underline'); await expect(b).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)'); expect((await b.boundingBox())!.height, name).toBeGreaterThanOrEqual(48); }
  await expect(page.getByRole('button', { name: 'Join this Fireside' })).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

/** L1536: DM Sans letters are half their size high, Cormorant's two fifths. Text he had at 30px (15px at 200%) must not look smaller once it is set in Cormorant: 36px or more. */
test('at 200% on a small phone the large lines read no smaller than the plain text did', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', JSON.stringify({ textScale: 2 })));
  for (const [url, sel] of [['/crews/first', 'main ul > li'], ['/crews/start', 'main ul > li'], ['/firesides/rules?room=fs-a', 'ol > li'], [`/posts/${ID}/delete`, 'blockquote']] as const) { await open(page, url); await expect(page.locator(sel).first(), url).toBeVisible();
    expect(await size(page, sel), url).toBeGreaterThanOrEqual(36);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), url).toBeLessThanOrEqual(0); }
});
