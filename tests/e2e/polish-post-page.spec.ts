import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { settled } from './targets';

/** L1537 to L1539: one post with its replies, reporting a post, and what comes after a check-in. Only the look changed; what a press does is in reactions-membership, protect-offline and majita-batch-06-part2. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', now = new Date().toISOString();
const reply = (n: number, more = {}) => ({ id: ID.replace(/1$/, String(n)), handle: 'synthetic_lebo_with_a_long_name', mine: false, body: 'Same here, brother. One day at a time.', createdAt: now, edited: false, canEdit: false, canMark: false, helpful: false, ...more });
const post = (more = {}) => ({ id: ID, parentId: null, handle: 'synthetic_sipho', roomId: 'father', roomName: 'Fatherhood', body: 'First weekend with the children on my own. I have no plan yet.', createdAt: now, edited: false, mine: false, myRespect: true, mySolidarity: false, mySaved: false, rallyOpen: false, rallyAsk: 'can', maxLength: 2000, replies: 'open', items: [reply(2), reply(3, { canMark: true })], more: null, counts: null, own: null, ...more });
async function open(page: Page, url: string, p: object = post()) {
  await page.unrouteAll(); await page.route(new RegExp('/api/posts/' + ID), (r) => r.fulfill({ json: { ok: true, post: p } }));
  await page.goto(url); await expect(page.locator('main h1')).toBeVisible(); await settled(page);
}
const PAGES = [`/posts/${ID}`, `/posts/report?post=${ID}&handle=synthetic_sipho`];

for (const [theme, width, text] of [['light', 390, 1], ['dark', 320, 1], ['light', 320, 2], ['dark', 390, 2]] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%: nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow(); await page.setViewportSize({ width, height: 740 });
    await page.addInitScript(([t, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.access.v1', a); }, [theme, JSON.stringify({ textScale: text })] as const);
    for (const url of PAGES) { await open(page, url);
      const bad = await page.evaluate(() => { const out: string[] = []; if (document.documentElement.scrollWidth > innerWidth) out.push('page is too wide');
        for (const e of document.querySelectorAll<HTMLElement>('main :is(a, button)')) { const b = e.getBoundingClientRect(); if (b.width && (b.width < 47.5 || b.height < 47.5)) out.push(`small: ${e.textContent!.trim().slice(0, 30)} ${b.width}x${b.height}`); }
        return out; });
      expect(bad, url).toEqual([]);
      expect((await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${v.id} ${v.nodes[0]?.target}`), url).toEqual([]); }
  });

test('one post: his words are the largest text after his name, and a reaction he gave is underlined', async ({ page }) => {
  await open(page, PAGES[0]);
  const size = (s: string) => page.locator(s).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await size('.body')).toBeGreaterThan(await size('.rep-body'));
  await expect(page.locator('[data-action="n8.respect"]')).toHaveCSS('text-decoration-line', 'underline'); await expect(page.locator('[data-action="n8.solidarity"]')).toHaveCSS('text-decoration-line', 'none');
  await expect(page.locator('article')).toHaveCSS('box-shadow', 'none');
});

test('reporting: "worried about him" comes first and is the only card; the picked rule is underlined', async ({ page }) => {
  await open(page, PAGES[1]);
  const worried = page.locator('aside.panel'); await expect(worried).not.toHaveCSS('box-shadow', 'none'); await expect(worried.locator('[data-action="n9.worried"]')).toBeVisible();
  await expect(page.locator('form.panel')).toHaveCSS('box-shadow', 'none');
  expect((await worried.boundingBox())!.y).toBeLessThan((await page.locator('form.panel').boundingBox())!.y);
  const cat = page.locator('.cat'); await cat.nth(1).click(); await expect(cat.nth(1)).toHaveCSS('text-decoration-line', 'underline'); await expect(cat.nth(0)).toHaveCSS('text-decoration-line', 'none');
});

test('L1539: after a check-in the ways to talk are an open list, each one 48px high, with Not now clear of the last', async ({ page }) => {
  test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE — this test DID NOT RUN');
  await page.setViewportSize({ width: 320, height: 700 }); await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, true, false, false] }) })).status, 'pp_' + Math.random().toString(36).slice(2, 10))).toBe(200);
  await Promise.all([page.waitForResponse((r) => r.url().endsWith('/api/me')), page.goto('/?screen=home&overlay=checkin')]);
  await page.locator('[data-action="m.pickAndClose"]').nth(2).click(); await page.locator('[data-action="checkIn"]').click();
  const row = page.locator('[data-screen-code="MJ-22"]'), pro = row.getByRole('button', { name: 'Talk to a professional' }); await expect(pro).toBeVisible(); await expect(row).toHaveCSS('box-shadow', 'none');
  for (const e of await row.locator('li :is(a, button):visible').all()) expect((await e.boundingBox())!.height).toBeGreaterThanOrEqual(48);
  const last = (await row.locator('details').first().boundingBox())!, no = (await row.getByRole('button', { name: 'Not now' }).boundingBox())!; expect(no.y - (last.y + last.height)).toBeGreaterThanOrEqual(8);
});
