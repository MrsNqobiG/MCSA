import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const PAGES = ['avatar/making', 'avatar/do-over', 'avatar/do-over/vote', 'avatar/do-over/result'];
const page = (r: string) => fs.readFileSync(`src/routes/${r}/+page.svelte`, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

describe('G49: recovered pages, batch 6', () => {
  it('nothing is kept or sent from a page that has no server behind it', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/localStorage|sessionStorage|indexedDB|method:\s*['"]POST/);
  });

  it('none says that something was sent, or posted for a vote, or that a person is told', () => {
    for (const r of PAGES) expect(page(r), r).not.toMatch(/request sent|report sent|is muted|vote counted|tell us|we'll let you know/i);
  });

  it('the day a do-over endpoint appears, these pages must be connected', () => {
    const api = fs.readdirSync('src/routes/api', { recursive: true }).map(String);
    expect(api.length).toBeGreaterThan(20);
    expect(api.filter((f) => /do-?over/i.test(f))).toEqual([]);
  });
});
