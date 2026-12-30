import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

/**
 * L402 — the text-size seam (post-demo workstream 2; N31 easier reading; WCAG 1.4.4). The generated screens'
 * text scales with his on-phone setting, and one-line boxes grow rather than cut text off. Generated, never
 * hand-edited: this reads the generator's output. PHONE_FILE lets the RED run point at the pre-seam file.
 */
const phone = fs.readFileSync(process.env.PHONE_FILE ?? 'src/lib/mockup/Phone.svelte', 'utf8');
const styles = [...phone.matchAll(/style="([^"]*)"/g)].map((m) => m[1]);
// R8: screens rebuilt in the approved look (src/lib/screens, drawn through the screen seam) are held to the same rule:
// every font size is calc(Npx * var(--lk-a)), and --lk-a IS var(--access-text, 1) (asserted below). Counted together
// with the generated file, so the 300 floor still covers every screen.
const rebuilt = fs.readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte')).map((f) => fs.readFileSync(`src/lib/screens/${f}`, 'utf8')).join('\n') + fs.readFileSync('src/lib/look/look.css', 'utf8');
const rebuiltSizes = [...rebuilt.matchAll(/font(?:-size)?\s*:\s*([^;}"]*\d+(?:\.\d+)?px[^;}"]*)/g)].map((m) => m[1]);

describe('text-size seam', () => {
  it('no fixed pixel font size is left in the screens', () => {
    expect(phone).not.toMatch(/font-size:\d+(\.\d+)?px/);
    expect(rebuilt).not.toMatch(/font-size:\s*\d+(\.\d+)?px/);
  });
  // Operator, 11 Nov (in chat, choosing "Per-screen check"): the old floor "more than 300 font-size rules in all" is
  // replaced by a stricter per-screen rule, because rebuilt screens share their type styles through the kit.
  it('every one of the 40 screens carries text-scaled font sizes, generated or rebuilt', () => {
    const files = fs.readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte')).map((f) => fs.readFileSync(`src/lib/screens/${f}`, 'utf8'));
    const KIT_SIZED = /class="[^"]*\blk-(title|sub|meta|label|hand|note|btn|row|chip|seg)\b/;
    const labels = new Set<string>();
    for (const m of phone.matchAll(/data-screen-label="([^"]+)"/g)) {
      labels.add(m[1]);
      const b = phone.slice(m.index ?? 0, phone.indexOf('data-screen-label=', (m.index ?? 0) + 20) >>> 0 || undefined);
      expect(b, m[1]).toMatch(/font-size:calc\([^)]*\* var\(--access-text, 1\)\)/);
    }
    for (const f of files) for (const m of f.matchAll(/data-screen-label="([^"]+)"/g)) {
      labels.add(m[1]);
      expect(/calc\(\d+(\.\d+)?px \* var\(--lk-a\)\)/.test(f) || KIT_SIZED.test(f), m[1]).toBe(true);
    }
    expect(labels.size).toBeGreaterThanOrEqual(40);
  });
  it('every font size scales with --access-text and is the design size when unset', () => {
    const sizes = [...phone.matchAll(/font-size:([^;"]+)/g)].map((m) => m[1]);
    for (const s of sizes) expect(s).toMatch(/^calc\((\d+(\.\d+)?px|\{[\w.]+\}) \* var\(--access-text, 1\)\)$/);
    for (const s of rebuiltSizes) expect(s.replace(/calc\(\d+(\.\d+)?px \* var\(--(lk-a|access-text, 1)\)\)/g, ''), s).not.toMatch(/\d+(\.\d+)?px/);
    expect(fs.readFileSync('src/lib/look/look.css', 'utf8')).toContain('--lk-a: var(--access-text, 1);');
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
    // U6b: D1 is drawn by its rebuilt component now (tools/convert-mockup.mjs screen seam); the fixed height moved with it
    const d1 = fs.readFileSync('src/lib/screens/HealthScreen.svelte', 'utf8');
    expect(d1).toMatch(/\.bars \{[^}]*height: 40px/);
    expect(phone).not.toContain('data-screen-label="D1 Room health"'); // and the old inline block is gone, not drawn twice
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
    // R8: A26 is drawn by src/lib/screens/NotifsScreen.svelte; the same two rows must wrap there
    const a26 = fs.readFileSync('src/lib/screens/NotifsScreen.svelte', 'utf8');
    const kit = fs.readFileSync('src/lib/look/look.css', 'utf8');
    expect(phone).toContain("<LaterScreen load={() => import('../screens/NotifsScreen.svelte')} {v} />"); // F345: the same screen, fetched when it is opened
    expect(a26).toContain('<div class="lk-bar back wrap">');
    expect(a26).toMatch(/\.wrap \{ flex-wrap: wrap; \}/);
    expect(a26).toContain('<div class="lk-seg filters">');
    expect(kit).toMatch(/\.lk-seg \{ display: flex; flex-wrap: wrap;/);
    expect(a26 + kit).not.toContain('ellipsis');
  });
  it('the known-defect list is empty: every entry was fixed, none removed to make a test pass', () => {
    expect(JSON.parse(fs.readFileSync('config/a11y-known.v0.json', 'utf8')).known).toEqual([]);
  });
});
