import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const read = (f: string) => fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '');
const EXPLAIN = ['better-man/courses/awards', 'settings/dead-zone', 'welcome/invite'];

describe('G58: recovered pages, batch 8', () => {
  it('a page with no server behind it has nothing to press, type or keep', () => {
    for (const r of EXPLAIN) expect(read(`src/routes/${r}/+page.svelte`), r).not.toMatch(/localStorage|sessionStorage|indexedDB|<form|<input|<textarea|<button|<Field|<Toggle|vote saved|code accepted|active on this phone/i);
  });

  it('the day votes, invites or a signal history exist, these pages must be connected', () => {
    const api = fs.readdirSync('src/routes/api', { recursive: true }).map(String);
    expect(api.length).toBeGreaterThan(20);
    expect(api.filter((f) => /course.*award|vote|invite|cohort/i.test(f))).toEqual([]);
    expect(fs.readdirSync('src/lib', { recursive: true }).map(String).filter((f) => /dead-?zone|signal-history/i.test(f))).toEqual([]);
  });

  it('every page is reached from a page that already exists', () => {
    for (const [from, to] of [['better-man/courses', '/better-man/courses/awards'], ['settings/phone-mode', '/settings/dead-zone'], ['welcome/about', '/welcome/invite'], ['expert', '/expert/sessions']])
      expect(read(`src/routes/${from}/+page.svelte`), to).toContain(`href="${to}"`);
  });

  it("the professional's page checks him on the server for reading and for deciding, and records the read", () => {
    const src = read('src/routes/expert/sessions/+page.server.ts');
    expect(src.match(/requireStaff\(locals, \['expert'\]/g)).toHaveLength(2); // load and the one action
    expect(src).toMatch(/recordStaffRead\(me, .*'booking'\)/);
    expect(src).toContain("'cache-control': 'no-store'");
    expect(read('src/routes/expert/sessions/+page.svelte')).not.toMatch(/save availability|weekly cap|memberId/i);
  });
});
