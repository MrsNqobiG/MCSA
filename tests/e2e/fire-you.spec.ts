import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { pressInView, settled } from './targets';

/** G114: his own pages (goals, journal, awards, milestones, pros, editing and seeing his profile) without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', now = new Date().toISOString(), LONG = 'synthetic_thabo_with_a_long_name';
const API: Record<string, object> = {
  '/api/me': { signedIn: true, handle: LONG, avatarRecipe: { preset: 'p1' } },
  '/api/me/public': { public: { handle: LONG, avatarRecipe: {}, joinedAt: now, rooms: ['Fatherhood'], province: 'Gauteng', languages: ['English', 'isiZulu'], aims: { labels: ['Better sleep'], who: 'everyone' }, scene: null, crews: [{ id: ID, name: 'Synthetic Early Risers', hidden: false }],
    shoutouts: [{ from: 'synthetic_sipho', line: 'Showed up when it counted.', reason: null }], posts: [{ id: ID, room: 'Fatherhood', body: 'Synthetic words.', at: now }] } },
  '/api/me/awards': { awards: [{ crewId: ID, crew: 'Synthetic Early Risers', month: '2026-12-01', name: 'The Steady One' }], inCrew: true },
  '/api/me/progress': { progress: { days: ['2026-12-20', '2026-12-21'], weekStart: '2026-12-21', backedThisWeek: 0, milestones: [{ kind: 'first-plan-step', reachedOn: '2026-12-21' }] } },
  '/api/profile/details': { province: null, languages: [], choices: { provinces: ['Gauteng'], languages: ['English', 'isiZulu'] } },
  '/api/rooms/prefs': { rooms: [{ id: ID, name: 'Fatherhood', notify: true, showOnProfile: true, neverOnProfile: false }, { id: 'r2', name: 'Money', notify: true, showOnProfile: false, neverOnProfile: false }] },
  '/api/bookings': { bookings: [{ id: ID, expertHandle: 'dr_synthetic', mode: 'video', status: 'confirmed', startsAt: new Date(Date.now() + 864e5).toISOString(), endsAt: new Date(Date.now() + 9e7).toISOString() }] },
};
const PAGES = ['/goals', '/journal', '/profile/awards', '/profile/milestones', '/profile/pros', '/profile/edit', '/profile/preview', '/profile/avatar'];
async function ready(page: Page) {
  await page.route(/\/api\//, (r) => { const j = API[new URL(r.request().url()).pathname]; return j ? r.fulfill({ json: { ok: true, ...j } }) : r.fallback(); });
  await page.goto('/goals');
  await page.getByRole('button', { name: 'Set a goal' }).click();
  await page.getByLabel('Fatherhood & relationships').check();
  await page.getByLabel('Your goal, in your own words').fill('Phone-free time with my child');
  await page.getByLabel('When (a time or a place)').fill('after supper');
  await page.getByLabel('I will (one tiny step)').fill('put my phone in the kitchen');
  await pressInView(page.getByRole('button', { name: 'Save my goal' }));
  await expect(page.locator('h3')).toHaveText('Phone-free time with my child');
  await page.goto('/journal');
  await page.locator('#entry').fill('Synthetic line about a good day.');
  await pressInView(page.getByRole('button', { name: 'Save to this phone' }));
  await expect(page.locator('.text')).toHaveText('Synthetic line about a good day.');
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few he holds, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await ready(page); const found: string[] = [];
    for (const path of PAGES) {
      await page.goto(path); await expect(page.locator('main:is([data-state="ok"], [data-state="ready"])')).toBeVisible(); await page.waitForLoadState('networkidle'); await settled(page);
      if (path === '/profile/milestones') await expect(page.locator('[data-milestone]')).toHaveCount(1);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, h3, p, li, legend, textarea')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, form, fieldset, li, .panel')) if (getComputedStyle(e).boxShadow !== 'none' && !e.matches('.goal, .item, .who')) out.push('a box');
        for (const e of el.querySelectorAll<HTMLElement>('p:empty')) if (e.offsetHeight && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') out.push('an empty strip');
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${path}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the plain help card in the journal keeps its frame, and his goal is the strong thing on his goals', async ({ page }) => {
  await ready(page);
  await page.goto('/goals'); expect(await page.locator('h3').evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(30);
  expect(await page.locator('.goal').first().evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none'); // each goal keeps its card (operator, 26 Dec)
  await page.goto('/journal'); await page.locator('#entry').fill('I want to die'); await pressInView(page.getByRole('button', { name: 'Save to this phone' }));
  const card = page.locator('aside.card'); await expect(card).toBeVisible();
  expect(await card.evaluate((e) => { const c = getComputedStyle(e); return [c.borderTopWidth, c.fontFamily.split(',')[0]]; })).toEqual(['2px', 'system-ui']);
});
