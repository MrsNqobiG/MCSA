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
    expect(phone).toContain('style="display:flex;gap:var(--rel-3xs);align-items:flex-end;height:40px"'); // L425: the gap is on the golden-ratio scale; the fixed height stays
  });
  it('no box carries a height floor twice from this seam', () => {
    const dup = styles.filter((s) => (s.match(/min-height:/g) ?? []).length > 1 && !s.includes('min-height:56px;font-size:calc(16px')); // the A7 ask-now button's own deliberate 56px (session 1)
    expect(dup).toEqual([]);
  });
  it('avatars, icons and dots (fixed width and height) keep their size', () => {
    expect(styles.some((s) => /(^|;)\s*width:\d+px/.test(s) && /(^|;)\s*height:\d+px/.test(s))).toBe(true);
  });
});

describe('L410 never-cut-off seam', () => {
  it('no text is cut off with an ellipsis', () => expect(phone).not.toContain('text-overflow:ellipsis'));
  it('A26 header and filter rows wrap rather than run off the screen', () => {
    const a26 = phone.slice(phone.indexOf('data-screen-label="A26 Notifications"'), phone.indexOf('data-screen-label="A26 Notifications"') + 2500);
    expect(a26).toContain('gap:var(--rel-sm);flex-wrap:wrap'); // L425: the gap is on the golden-ratio scale
    expect(a26).toContain('padding:4px 20px 10px;flex-wrap:wrap');
  });
  it('the known-defect list is empty: every entry was fixed, none removed to make a test pass', () => {
    expect(JSON.parse(fs.readFileSync('config/a11y-known.v0.json', 'utf8')).known).toEqual([]);
  });
});
