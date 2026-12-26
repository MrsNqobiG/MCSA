import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pressInView, settled } from './targets';

/** G115: shoutouts, Firesides, events, new majita, his week of check-ins and posting a win, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
test.beforeEach(() => { test.skip(!process.env.PG_URL_OWNER, 'NO DATABASE: this test DID NOT RUN'); });
const at = (h: number) => new Date(Date.now() - h * 3600e3).toISOString(), RULES = ['Synthetic rule one.', 'Synthetic rule two.'];
const FS = (id: string, name: string) => ({ id, name, desc: 'A synthetic Fireside for a test.', rules: RULES, welcome: 'Howzit.' });
const weekly = { state: 'live', held: true, day: 'Friday', time: '19:00', questions: ['How was your week?', 'What helped?', 'What is next?'], startsAt: at(0.5), openedAt: at(0.4), endsAt: at(-0.5) };
const API: Record<string, object> = {
  '/api/shoutouts': { received: [{ id: 's1', from: 'synthetic_sipho', line: 'You showed up when it counted.', reason: null, shownOn: 'none', at: at(2) }], sent: [{ id: 's2', to: 'synthetic_lebo', line: 'Thanks for the lift.', at: at(5) }], people: ['synthetic_lebo', 'synthetic_sipho'], anyone: true },
  '/api/welcome': { card: { handle: 'synthetic_me', rooms: [], shared: false, showRooms: false, standing: 'open' }, strip: [{ handle: 'synthetic_new_man', rooms: ['Fatherhood'], mine: false, welcomed: false }], more: false },
  '/api/firesides': { firesides: [FS('fs-a', 'Synthetic Fireside'), FS('fs-b', 'Another synthetic Fireside')], mine: ['fs-a'] },
  '/api/rooms/fs-a/posts': { posts: [{ id: 'p1', handle: 'synthetic_sipho', mine: false, body: 'Synthetic howzit.', createdAt: at(1) }] },
  '/api/rooms/fs-a/about': { name: 'Synthetic Fireside', heldBy: 'synthetic_mod', own: true, rules: RULES, house: RULES, pins: [{ id: 'n1', title: 'A synthetic pin', url: null, postId: 'p1', byRole: 'moderator' }], weekly },
  '/api/rooms/fs-a/weekly': { room: { id: 'fs-a', name: 'Synthetic Fireside' }, weekly, words: [{ id: 'w1', handle: 'synthetic_sipho', mine: false, body: 'A synthetic answer.', createdAt: at(0.2) }] },
};
const PAGES: [string, ((p: Page) => Promise<void>)?][] = [
  ['/shoutouts'], ['/shoutouts/new'], ['/majita/new-brothers'], ['/firesides/request'], ['/firesides/rules?room=fs-a'], ['/events'], ['/events/linkups'], ['/events/linkups/new'], ['/wins/new'],
  ['/firesides/ritual?room=fs-a', async (p) => { await pressInView(p.locator('[data-action="n11.join"]')); await expect(p.locator('[data-words]')).toBeVisible(); }],
  ['/firesides', async (p) => { await pressInView(p.getByRole('button', { name: 'Open the conversation' })); await expect(p.locator('.posts li')).toHaveCount(1); }],
  ['/majita/week/check-ins', async (p) => { await pressInView(p.locator('[data-action="mj24.on"], [data-action="mj24.off"]').first()); await expect(p.locator('main[data-state="on"] ol li')).toHaveCount(7); expect(await p.locator('main ol').evaluate((e) => getComputedStyle(e).paddingLeft)).toBe('0px'); }],
];
async function join(page: Page) {
  await page.goto('/help');
  expect(await page.evaluate(async (h) => (await fetch('/api/auth/signup', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ handle: h, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] }) })).ok, 'tg_' + Math.random().toString(36).slice(2, 10))).toBe(true);
  await page.route(/\/api\//, (r) => { const j = API[new URL(r.request().url()).pathname]; return j && r.request().method() === 'GET' ? r.fulfill({ json: { ok: true, ...j } }) : r.fallback(); });
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few he holds, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await join(page); const found: string[] = [];
    let ev = '';
    for (const [path, open] of [...PAGES, ['event'], ['rsvp']] as typeof PAGES) {
      if (path === 'event') { await page.goto('/events'); ev = (await page.locator('main a[href^="/events/"]:not([href*="linkups"])').first().getAttribute('href'))!; }
      const url = path === 'event' ? ev : path === 'rsvp' ? ev + '/rsvp' : path;
      await page.goto(url); await page.waitForLoadState('networkidle'); await expect(page.locator('main h1')).toBeVisible(); await open?.(page); await settled(page);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, h3, p, li, legend, textarea, input:not([type="checkbox"])')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not(.lk-switch, .lk-switch *), a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, form, li, ol, .panel')) if (getComputedStyle(e).boxShadow !== 'none' && !e.matches('.thread') && !e.matches('.got, .evt-rsvp .panel')) out.push('a box');
        for (const e of el.querySelectorAll<HTMLElement>('p:empty')) if (e.offsetHeight && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') out.push('an empty strip');
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${url}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${url}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the shoutout he got is the strong thing, and the question before he joins a private Fireside keeps its frame', async ({ page }) => {
  await join(page);
  await page.goto('/shoutouts'); const size = (sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
  expect(await size('.got .body')).toBeGreaterThanOrEqual(26); expect(await size('[data-sent] .body')).toBeLessThan(20);
  expect(await page.locator('.got').first().evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none'); // what he was given keeps its card (operator, 26 Dec)
  await page.goto('/firesides'); await pressInView(page.getByRole('button', { name: 'Join this Fireside' }));
  expect(await page.getByRole('dialog').evaluate((e) => getComputedStyle(e).boxShadow)).toContain('inset');
});

test('largest text on a small phone: the message box can never widen the Firesides page (G128, Firefox)', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.addInitScript(() => localStorage.setItem('mcsa.access.v1', '{"textScale":2}'));
  await join(page); await page.goto('/firesides');
  await pressInView(page.getByRole('button', { name: 'Open the conversation' })); await expect(page.locator('.posts li')).toHaveCount(1);
  await page.addStyleTag({ content: 'textarea { width: 403px !important; }' }); // the width Firefox counts for it; Chromium squeezes it by itself
  expect(await page.locator('main ul > li, .thread, main form').evaluateAll((all) => Math.max(...all.map((e) => e.getBoundingClientRect().right)))).toBeLessThanOrEqual(320);
});
