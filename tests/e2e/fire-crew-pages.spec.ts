import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from './targets';

/** G113: inside a crew (its page, goal, huddle, awards, leave, merge) and joining or starting one, without cards (docs/design/fire-2026-12-25). Only the look changed. */
test.use({ serviceWorkers: 'block' });
const ID = '00000000-0000-4000-8000-000000000001', C = `/crews/${ID}`, soon = new Date(Date.now() + 2 * 864e5).toISOString(), now = new Date().toISOString();
const card = { id: ID, name: 'Synthetic Early Risers', theme: 'Fatherhood', sensitive: false, language: 'English', time: 'Weekday evenings', province: 'Gauteng', guide: 'A moderator guides this crew.', extraLine: 'We start on time.' };
const messages = [{ id: ID, mine: false, handle: 'synthetic_thabo', at: now, reply: false, body: 'Made the first week. Slow, but there.' }, { id: ID.replace(/1$/, '2'), mine: true, handle: 'synthetic_me', at: now, reply: true, body: 'Same here, brother.' }];
const goal = { text: 'Phone one brother this week', mine: false, done: ['synthetic_thabo'] };
const crew = { ...card, code: 'SYNTH-42', smallCrew: true, huddle: { state: 'upcoming', startsAt: soon, opener: { me: true, handle: 'synthetic_me' } }, goal, messages, older: true, heavyRead: false,
  me: { suggest: true, hideRow: false, muteNudges: false, wantsMove: false }, members: [{ handle: 'synthetic_me', me: true }, { handle: 'synthetic_thabo_with_a_long_name', me: false }] };
const huddle = (state: string) => ({ state, startsAt: soon, opener: { me: true, handle: 'synthetic_me' }, crew: { id: ID, name: card.name }, messages, mayClose: true });
const awards = { state: 'on', on: true, next: soon.slice(0, 10), given: [{ handle: 'synthetic_me', me: true, name: 'The Steady One' }, { handle: 'synthetic_thabo', me: false, name: 'First to Ask' }],
  suggest: { men: [{ handle: 'synthetic_thabo', pick: null }], names: ['The Steady One', 'First to Ask'] } };
const PAGES: [string, string?][] = [[C], [`${C}/goal`], [`${C}/huddle`, 'upcoming'], [`${C}/huddle`, 'live'], [`${C}/huddle`, 'ended'], [`${C}/awards`], [`${C}/awards/suggest`], [`${C}/leave`], [`${C}/merge`], ['/crews/join'], ['/crews/start']];
async function open(page: Page, path: string, state = 'upcoming', own: object = crew) {
  await page.unrouteAll();
  await page.route(/\/api\/crews/, (r) => { const u = new URL(r.request().url()).pathname;
    return r.fulfill({ json: { ok: true, ...(u.endsWith('/huddle') ? { huddle: huddle(state) } : u.endsWith('/awards') ? { awards } : u.endsWith('/merge') ? { offer: { ...card, name: 'Synthetic Sunday Cooks' } } : { crew: own }) } }); });
  await page.goto(path); await expect(page.locator('main:is([data-state="ok"], [data-screen-code="N87"], [data-screen-code="N88"])')).toBeVisible(); await settled(page);
}

for (const [theme, width, text, mode] of [['light', 390, 1, 'best'], ['light', 320, 1, 'offline'], ['dark', 390, 1, 'best'], ['dark', 320, 2, 'saver']] as const)
  test(`${theme}, ${width}px, text at ${text * 100}%, ${mode}: no boxes but the few he holds, nothing cut off, every control is 48px, axe finds nothing`, async ({ page }) => {
    test.slow();
    await page.setViewportSize({ width, height: 700 });
    await page.addInitScript(([t, m, a]) => { localStorage.setItem('mcsa.theme.v1', t); localStorage.setItem('mcsa.mode.v1', m); localStorage.setItem('mcsa.access.v1', a); }, [theme, mode, JSON.stringify({ textScale: text })] as const);
    const found: string[] = [];
    for (const [path, state] of PAGES) {
      await open(page, path, state);
      found.push(...(await page.locator('main').evaluate((el) => { const w = document.documentElement.clientWidth, out: string[] = [];
        if (document.documentElement.scrollWidth > w) out.push('the page is wider than the phone');
        for (const e of el.querySelectorAll<HTMLElement>('button, a, h1, h2, p, li, legend, input, select, textarea')) { const b = e.getBoundingClientRect(); if (b.width <= 1) continue;
          if (b.left < -1 || b.right > w + 1) out.push('cut: ' + e.textContent?.trim());
          if (e.matches('button, a') && !e.closest('.lk-switch') && (b.height < 47.5 || b.width < 47.5)) out.push(`small: ${e.textContent?.trim()} ${Math.round(b.width)}x${Math.round(b.height)}`); }
        for (const e of el.querySelectorAll('section, aside, form, fieldset, li, p')) if (getComputedStyle(e).boxShadow !== 'none' && !e.matches('li[data-award], .crew-card')) out.push('a box');
        for (const e of el.querySelectorAll<HTMLElement>('p:empty')) if (e.offsetHeight && getComputedStyle(e).backgroundColor !== 'rgba(0, 0, 0, 0)') out.push('an empty strip');
        if (/invalid date|undefined|\[object/i.test(el.textContent ?? '')) out.push('broken words');
        return out; })).map((x) => `${path} ${state ?? ''}: ${x}`));
      found.push(...(await new AxeBuilder({ page }).include('main').analyze()).violations.map((v) => `${path} ${state ?? ''}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(found).toEqual([]);
  });

test('the goal is the strong thing on its page, and nothing counts the men or ranks them', async ({ page }) => {
  await open(page, `${C}/goal`);
  const h = page.getByRole('heading', { name: goal.text });
  expect(await h.evaluate((e) => parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(34);
  await expect(page.locator('[data-done]')).toHaveText('Done: synthetic_thabo');
  await open(page, `${C}/awards`); expect(await page.locator('li[data-award]').first().evaluate((e) => getComputedStyle(e).boxShadow)).not.toBe('none'); // an award keeps its card (operator, 26 Dec)
  await open(page, C);
  await expect(page.locator('main')).not.toContainText(/\d+ (men|members|brothers)|streak|rank/i);
  await expect(page.locator('.chat .by').nth(1)).toContainText('You'); // his own message is told by a word, not only a colour
});
