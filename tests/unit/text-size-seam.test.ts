import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L402 — the text-size seam (post-demo workstream 2; N31 easier reading; WCAG 1.4.4). The generated screens'
 * text scales with his on-phone setting, and one-line boxes grow rather than cut text off. Generated, never
 * hand-edited: this reads the generator's output. PHONE_FILE lets the RED run point at the pre-seam file.
 */
const phone = fs.readFileSync(process.env.PHONE_FILE ?? 'src/lib/mockup/Phone.svelte', 'utf8');
const styles = [...phone.matchAll(/style="([^"]*)"/g)].map((m) => m[1]);

describe('text-size seam', () => {
  it('no fixed pixel font size is left in the screens', () => {
    expect(phone).not.toMatch(/font-size:\d+(\.\d+)?px/);
  });
  it('every font size scales with --access-text and is the design size when unset', () => {
    const sizes = [...phone.matchAll(/font-size:([^;"]+)/g)].map((m) => m[1]);
    expect(sizes.length).toBeGreaterThan(300);
    for (const s of sizes) expect(s).toMatch(/^calc\((\d+(\.\d+)?px|\{[\w.]+\}) \* var\(--access-text, 1\)\)$/);
  });
  it('a box with a fixed height and no fixed width grows (min-height), except bars and %-sized chart boxes', () => {
    const fixed = [...phone.matchAll(/style="([^"]*)"/g)].filter((m) => {
      const h = m[1].match(/(^|;)\s*height:(\d+(?:\.\d+)?)px/);
      if (!h || /(^|;)\s*width:\d/.test(m[1]) || Number(h[2]) <= 12) return false;
      const inner = phone.slice((m.index ?? 0) + m[0].length, (m.index ?? 0) + m[0].length + 600).split('</')[0];
      return !/height:\s*(\{|\d+(\.\d+)?%)/.test(inner);
    }).map((m) => m[1]);
    expect(fixed).toEqual([]);
  });
  it('the heat-bar chart keeps its fixed height, so its % bars do not collapse (L402 review)', () => {
    expect(phone).toMatch(/style="display:flex;gap:3px;align-items:flex-end;height:40px"/);
  });
  it('no box carries a height floor twice from this seam', () => {
    const dup = styles.filter((s) => (s.match(/min-height:/g) ?? []).length > 1 && !s.includes('min-height:56px;font-size:calc(16px')); // the A7 ask-now button's own deliberate 56px (session 1)
    expect(dup).toEqual([]);
  });
  it('avatars, icons and dots (fixed width and height) keep their size', () => {
    expect(styles.some((s) => /(^|;)\s*width:\d+px/.test(s) && /(^|;)\s*height:\d+px/.test(s))).toBe(true);
  });
});
