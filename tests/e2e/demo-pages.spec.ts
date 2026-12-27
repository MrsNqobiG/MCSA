import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from './axe';
import { signInAsSyntheticExpert, signInAsDemoModerator, signInAsSyntheticAdmin } from './targets';
import expert from '../../config/expert-demo.v0.json' with { type: 'json' };
import moderator from '../../config/moderator-demo.v0.json' with { type: 'json' };
import admin from '../../config/admin-demo.v0.json' with { type: 'json' };
import grootman from '../../config/grootman-demo.v0.json' with { type: 'json' };
import men from '../../config/men-demo.v0.json' with { type: 'json' };

/** G62, G65: every demo screen opens from its list, waits until it is filled in, says nothing happened, and sends nothing. */
test.describe.configure({ mode: 'parallel' });
test.use({ viewport: { width: 320, height: 640 } });
type P = { code: string; title: string; blocks: { h: string; optional?: boolean; choices?: string[]; field?: string; ticks?: string[] }[]; act?: string; after?: string };
const SETS: { name: string; set: { base: string; pages: unknown }; from: string; enter?: (p: Page) => Promise<unknown> }[] = [
  { name: 'men', set: men, from: '/settings/about' },
  { name: 'grootmen', set: grootman, from: '' }, // the grootman home needs a real grootman; the list is opened by its address
  { name: 'professionals', set: expert, from: '/expert/sessions', enter: signInAsSyntheticExpert },
  { name: 'moderators', set: moderator, from: '/moderate', enter: (p) => signInAsDemoModerator(p) },
  { name: 'admins', set: admin, from: '/admin', enter: signInAsSyntheticAdmin }
];

for (const { name, set, from, enter } of SETS) test(`the demos for ${name}`, async ({ page }) => {
  test.setTimeout(600_000);
  const pages = Object.entries(set.pages as Record<string, P>);
  if (enter) {
    for (const u of [set.base, `${set.base}/${pages[0][0]}`]) expect((await page.goto(u))?.status(), 'signed out').toBe(403);
    test.skip(!(await enter(page)), 'NO DATABASE / no SEED_MOD_PASSPHRASE — this test DID NOT RUN');
  }
  const writes: string[] = [];
  if (from) {
    await page.goto(from);
    await page.locator(`main a[href="${set.base}"]`).click();
  } else await page.goto(set.base);
  await expect(page.locator('main .links a')).toHaveCount(pages.length);
  page.on('request', (r) => { if (r.method() !== 'GET') writes.push(new URL(r.url()).pathname); });
  for (const [slug, p] of pages) {
    await page.goto(`${set.base}/${slug}`);
    await expect(page.locator(`main[data-screen-code="${p.code}"] h1`), slug).toHaveText(p.title);
    expect(await page.locator('a, button').first().getAttribute('href'), 'help comes first').toBe('/help');
    expect(await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth), `${slug} overflows at 320 px`).toBe(false);
    expect(await page.locator('main dt').evaluateAll((all) => all.flatMap((e) => [...e.childNodes].filter((t) => t.nodeType === 3).flatMap((t) => [...(t as Text).data.matchAll(/[^\s\-–/]+/g)].filter((m) => {
      const r = document.createRange();
      r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length);
      return new Set([...r.getClientRects()].map((q) => Math.round(q.top))).size > 1;
    }).map((m) => m[0])))), `${slug}: a word broken in two`).toEqual([]);
    const axe = await new AxeBuilder({ page }).options({ rules: { 'target-size': { enabled: true } } }).analyze();
    expect(axe.violations.map((v) => `${slug} ${v.id}: ${v.nodes[0]?.target?.join(' ')}`)).toEqual([]);
    if (!p.act) continue;
    const act = page.getByRole('button', { name: p.act, exact: true });
    const parts = p.blocks.map((b, i) => ({ b, at: page.locator(`section[aria-labelledby="b${i}"]`) })).filter(({ b }) => !b.optional && (b.choices || b.field || b.ticks)); // G78: "Only if you want to" is left empty
    if (parts.length) { await expect(act, slug).toBeDisabled(); await expect(page.locator('#still'), slug).toHaveText(`Still to fill in: ${parts.map(({ b }) => b.h).join(', ')}`); }
    for (const { b, at } of parts) {
      if (b.choices) await at.getByLabel(b.choices[0], { exact: true }).check();
      if (b.field) await at.getByLabel(b.field, { exact: true }).fill('Example');
      for (const t of b.ticks ?? []) await at.getByLabel(t, { exact: true }).check();
    }
    await act.click();
    await expect(page.locator('main > [role="status"]'), slug).toHaveText(p.after as string);
  }
  expect(writes, 'something left the phone').toEqual([]);
});

test('G75: a button that switches on is readable at once, never half-faded', async ({ page }) => {
  const slug = Object.entries(men.pages as Record<string, P>).find(([, p]) => p.act && p.blocks.filter((b) => b.choices || b.field || b.ticks).length === 1 && p.blocks.some((b) => b.choices))![0];
  const p = (men.pages as Record<string, P>)[slug];
  await page.goto(`${men.base}/${slug}`);
  const choice = page.getByLabel(p.blocks.find((b) => b.choices)!.choices![0], { exact: true });
  await expect(choice).toBeEnabled();
  await expect(page.getByRole('button', { name: p.act, exact: true })).toBeDisabled();
  const seen = await choice.evaluate(async (el: HTMLElement) => {
    const b = document.querySelector<HTMLButtonElement>('main .lk-btn.wide')!, before = getComputedStyle(b).opacity;
    el.click();
    while (b.disabled) await new Promise(requestAnimationFrame);
    return [before, getComputedStyle(b).opacity];
  });
  expect(seen).toEqual(['0.5', '1']);
});
