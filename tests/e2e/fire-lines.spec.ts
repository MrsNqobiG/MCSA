import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import fs from 'node:fs';
import { TARGETS, settled } from './targets';

/** G125: what every open page of the fire design shares (docs/design/fire-2026-12-25): one look for a link in words, buttons under each
 *  other in one width, and nothing left of the heading's line. A page joins by carrying lk-open, so each new one is held to it too. */
test.use({ serviceWorkers: 'block' });
const open = TARGETS.filter((t) => { const f = `src/routes${t.url.split('?')[0]}/+page.svelte`; return t.group === 'native' && fs.existsSync(f) && fs.readFileSync(f, 'utf8').includes('lk-open'); }).map((t) => t.url);
const PARTS = 3;
for (const theme of ['light', 'dark'] as const) for (let part = 0; part < PARTS; part++)
  test(`${theme}, part ${part + 1}: one look for links, buttons in one width, one left edge`, async ({ page }) => {
    test.setTimeout(150_000);
    await page.setViewportSize({ width: 390, height: 800 });
    await page.addInitScript((t) => localStorage.setItem('mcsa.theme.v1', t), theme);
    const found: string[] = [], looks = new Set<string>(); let pages = 0;
    for (let i = part; i < open.length; i += PARTS) {
      await page.goto(open[i]); await expect(page.locator('main h1').first()).toBeVisible(); await page.waitForLoadState('networkidle'); await settled(page); pages++;
      const r = await page.evaluate(() => {
        const bad: string[] = [], links: string[] = [], groups = new Map<Element, DOMRect[]>(), say = (e: Element) => e.textContent!.trim().replace(/\s+/g, ' ').slice(0, 40);
        for (const b of document.querySelectorAll<HTMLElement>('main.lk-open :is(button, a).lk-btn')) if (b.offsetWidth) groups.set(b.parentElement!, [...(groups.get(b.parentElement!) ?? []), b.getBoundingClientRect()]);
        for (const [e, b] of groups) if (b.length > 1 && b.every((x, n) => !n || x.top >= b[n - 1].bottom - 1) && Math.max(...b.map((x) => x.width)) - Math.min(...b.map((x) => x.width)) > 4) bad.push(`widths differ: ${say(e)}`);
        const main = document.querySelector<HTMLElement>('main.lk-open'), left = main?.querySelector('h1')?.getBoundingClientRect().left ?? 0;
        for (const e of main?.querySelectorAll<HTMLElement>(':scope > :is(p, ul, section)') ?? []) if (e.offsetHeight && e.getBoundingClientRect().left < left - 1) bad.push(`left of the heading: ${say(e)}`);
        for (const a of main?.querySelectorAll<HTMLElement>(':is(p > a, .links a, a.back, a.quiet):not(.lk-btn)') ?? []) { const c = getComputedStyle(a); if (a.offsetHeight) links.push(`${c.color} ${c.fontWeight} ${c.textDecorationLine}`); }
        return { bad, links };
      });
      found.push(...r.bad.map((x) => `${open[i]}: ${x}`)); r.links.forEach((l) => looks.add(l));
      found.push(...(await new AxeBuilder({ page }).include('main').withRules(['color-contrast']).analyze()).violations.map((v) => `${open[i]}: ${v.id} ${v.nodes[0]?.target}`));
    }
    expect(pages).toBeGreaterThan(0);
    expect(found).toEqual([]);
    expect([...looks].length, [...looks].join(' | ')).toBeLessThanOrEqual(1);
  });
