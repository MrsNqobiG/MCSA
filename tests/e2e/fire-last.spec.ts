import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { pressInView, settled } from './targets';

/** G121: a challenge, rally questions, second looks, webinars, Goodbye and signed out, without cards (docs/design/fire-2026-12-25). Only the
    look changed. The two co-sign pages are walked, with axe at 320 px, by cosign-brother.spec.ts. */
test.use({ serviceWorkers: 'block' });
const N = '00000000-0000-4000-8000-00000000000', BRO = 'synthetic_with_long_name', soon = () => new Date(Date.now() + 3 * 864e5 + 6e4).toISOString();
const side = (name: string, mine: boolean) => ({ id: name.toLowerCase(), name, mine, playing: ['you', BRO], cheering: [], more: true });
const challenge = (n: number, more: object) => ({ id: N + n, phase: 'invited', theme: 'The long road', blurb: 'Seven days on the road.', sides: { from: side('Fatherhood', false), to: side('Money & hustle', true) },
  answerBy: soon(), endsAt: soon(), me: { play: null, cheer: null, mayAccept: true, manPowerOn: true }, won: null, ...more });
const CHALLENGES: Record<string, object> = { 1: challenge(1, {}), 2: challenge(2, { phase: 'running', me: { play: 'to', cheer: null, mayAccept: false, manPowerOn: false } }), 3: challenge(3, { phase: 'done', won: 'from', me: { play: 'to', cheer: null, mayAccept: false, manPowerOn: true } }) };
const post = (mine: boolean) => ({ id: N + 1, parentId: null, handle: mine ? 'you' : BRO, roomId: 'father', roomName: 'Fatherhood', body: 'My boy turned seven and he asked me to teach him to ride.', createdAt: soon(), edited: false, mine, myRespect: false, mySolidarity: false, mySaved: false, rallyOpen: false, rallyAsk: 'can', maxLength: 2000, replies: 'open', items: [], more: null, counts: null,
  own: mine ? { rally: { asked: true, answer: 'yes' }, showCounts: false, canEdit: false, editUntil: soon(), canReopen: false } : null });
const notice = (asked: boolean) => ({ id: N + 1, kind: 'removal', at: soon(), unread: false, what: 'post', roomId: 'father', room: 'Fatherhood', words: null, reason: 'It named another man.', note: null, until: null, state: 'active', secondLook: asked ? { at: soon(), state: 'kept', reason: 'It still names another man.' } : null });
const PAGES = [`/challenges/${N}1`, `/challenges/${N}2`, `/challenges/${N}3`, `/rally/request?post=${N}1`, `/rally/confirm?post=${N}1&mine`, `/appeals/new?notice=${N}1`, `/appeals/outcome?notice=${N}1`, '/webinars', '/goodbye', '/session-expired', '/recover/cant-get-in'];
async function join(page: Page) {
  await page.route('**/api/challenges/*', (r) => r.fulfill({ json: { ok: true, challenge: CHALLENGES[r.request().url().slice(-1)] } }));
  await page.route('**/api/posts/*', (r) => r.fulfill({ json: { ok: true, post: post(page.url().includes('mine')) } }));
  await page.route('**/api/notices/*', (r) => r.fulfill({ json: { ok: true, notice: notice(page.url().includes('outcome')) } }));
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    await join(page); const found: string[] = [];
    for (const url of PAGES) {
      await page.goto(url); await page.waitForLoadState('networkidle'); await expect(page.locator('main h1')).toBeVisible(); await expect(page.locator('main[data-state="loading"]')).toHaveCount(0); await settled(page);
      if (url === '/webinars') await pressInView(page.locator('[data-action="n5.confirm18"]'));
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, legend, textarea, .who, .handle, .name, .stage-name')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button:not(.lk-switch, .lk-switch *), a') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, .panel, li, ul, article, .stage, .step-card, label:not(:has(input:checked)), button.w-card:not([aria-pressed="true"])')) { const c = getComputedStyle(e); if (c.boxShadow !== 'none' && !c.boxShadow.includes('inset')) out.push('a box: ' + e.className); }
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${url}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${url}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

const px = (page: Page, sel: string) => page.locator(sel).first().evaluate((e) => parseFloat(getComputedStyle(e).fontSize));
test('each page has its one strong thing: the days left, his own words, the title he is reading', async ({ page }) => {
  await join(page);
  await page.goto(PAGES[1]); await expect(page.locator('.days')).toBeVisible(); expect(await px(page, '.days strong')).toBeGreaterThanOrEqual(38);
  await page.goto(PAGES[4]); await expect(page.locator('.words')).toBeVisible(); expect(await px(page, '.words')).toBeGreaterThanOrEqual(26);
  await page.goto('/webinars'); await pressInView(page.locator('[data-action="n5.confirm18"]'));
  const picked = page.locator('.w-card[aria-pressed="true"]'); await expect(picked).toHaveCount(1); // the one playing has a ring, and only it
  expect(await page.locator('.w-card').evaluateAll((all) => all.filter((e) => getComputedStyle(e).boxShadow !== 'none').length)).toBe(1);
});
