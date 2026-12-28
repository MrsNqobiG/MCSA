import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/** L1140: a style that names a colour or size nobody defined does nothing, and nothing says so: two pages had the browser's own blue ticks. */
describe('names in the styles', () => {
  it('every var(--name) with no second choice is defined somewhere in the app', () => {
    const defined = new Set<string>(), used: [string, string, string][] = [];
    for (const f of fs.globSync('src/**/*.{svelte,css,html,js,ts}')) {
      const src = fs.readFileSync(f, 'utf8');
      for (const m of src.matchAll(/(--[\w-]+)["']?\s*:|style:(--[\w-]+)|setProperty\(\s*['"](--[\w-]+)/g)) defined.add(m[1] ?? m[2] ?? m[3]);
      for (const m of src.matchAll(/([\w-]+):[^;:{}]*?var\((--[\w-]*\w)\)/g)) used.push([f, m[1], m[2]]);
    }
    expect(used.length).toBeGreaterThan(1000);
    // --t-ink was never defined. As a text colour it takes the colour around it, which is the right one, so those old lines may stay
    expect(used.filter(([, what, name]) => !defined.has(name) && !(name === '--t-ink' && what === 'color')).map((u) => u.join(' '))).toEqual([]);
  });
});
