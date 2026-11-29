import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { LOOK_STATIC_CSS, LOOK_STATIC_CSP_FONT_SRC } from '../../src/lib/generated/look-static';

/**
 * K1 (operator, 29 Nov, relayed: "speed up the website look"; the staff refusal page is "Website look, 5 languages").
 * The website look for a page the SERVER builds as a string, with no script and one hashed style block (the staff
 * refusal page, src/lib/server/staff-gate.ts on wip/staff-deny-default). One generated constant, from the same theme file
 * as the app's look, so nobody retypes a colour. It styles the refusal page's own markup: body, main, nav, section, h1,
 * p, a.go, .note. The help links (inside nav) stay PLAIN, as every help surface does.
 */
const theme = JSON.parse(fs.readFileSync('docs/extracted/overrides/theme.website.json', 'utf8'));
const light = (n: string) => String(theme.map.find((m: { name: string }) => m.name === n).light).toLowerCase();
const lum = (hex: string) => { const h = hex.replace('#', ''); const f = h.length === 3 ? [...h].map((c) => c + c).join('') : h; const c = [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]; };
const ratio = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rule = (sel: string) => { const m = LOOK_STATIC_CSS.match(new RegExp('(?:^|})' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}')); return m ? m[1] : null; };

describe('the website look for a script-less, server-built page', () => {
  it('styles every element the refusal page is made of', () => {
    for (const sel of ['body', 'main', 'section', 'h1', 'p', 'section a.go', 'nav a.go', 'a.go:focus-visible', '.note']) expect(rule(sel), sel).toBeTruthy();
  });
  it('is the website look: the theme file\'s own colours, the display face on the heading, a card on the page', () => {
    expect(rule('body')).toContain(`background:${light('page')}`);
    expect(rule('body')).toContain(`color:${light('text')}`);
    expect(rule('section')).toContain(`background:${light('surface')}`);
    expect(rule('h1')).toContain('"Cormorant Garamond"');
    expect(rule('body')).toContain('"DM Sans"');
  });
  it('the help links stay plain: the plain palette and the system font, never the website faces or the accent', () => {
    const help = rule('nav a.go')!;
    expect(help).toContain(`color:${String(theme.plain.text).toLowerCase()}`);
    expect(help).toContain(`background:${String(theme.plain.surface).toLowerCase()}`);
    expect(help).toContain('font-family:system-ui');
    expect(help).not.toMatch(/Cormorant|DM Sans|Montserrat|Caveat/);
  });
  it('every text colour meets 4.5:1 on its background (computed, not eyeballed)', () => {
    const pairs: [string, string, string][] = [
      ['text on page', light('text'), light('page')], ['text on card', light('text'), light('surface')],
      ['note on page', light('muted'), light('page')], ['note on card', light('muted'), light('surface')],
      ['button', light('surface'), light('text')], ['help link', String(theme.plain.text), String(theme.plain.surface)]
    ];
    for (const [what, fg, bg] of pairs) expect(ratio(fg, bg), what).toBeGreaterThanOrEqual(4.5);
    expect(rule('.note')).toContain(`color:${light('muted')}`);
    expect(rule('section a.go')).toContain(`background:${light('text')}`);
    expect(rule('section a.go')).toContain(`color:${light('surface')}`);
  });
  it('48 dp targets, a visible focus ring, and it works with no script and a strict policy', () => {
    expect(rule('section a.go')).toMatch(/min-height:5[0-9]px/);
    expect(rule('nav a.go')).toMatch(/min-height:(4[8-9]|5[0-9])px/);
    expect(rule('a.go:focus-visible')).toMatch(/outline:3px solid/);
    expect(LOOK_STATIC_CSS).not.toMatch(/@import|expression\(|javascript:|<|http/i);
    const urls = [...LOOK_STATIC_CSS.matchAll(/url\(([^)]*)\)/g)].map((m) => m[1].replace(/"/g, ''));
    expect(urls.length).toBeGreaterThan(0);
    for (const u of urls) { expect(u, u).toMatch(/^\/fonts\/[a-z0-9-]+\.woff2$/); expect(fs.existsSync('static' + u), u).toBe(true); }
    expect(LOOK_STATIC_CSP_FONT_SRC).toBe("font-src 'self'");
    expect(LOOK_STATIC_CSS.length).toBeLessThan(2500); // it rides on every refusal
  });
  it('is generated, never hand-edited: running the generator again gives exactly the committed file', () => {
    const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'mcsa-gen-'));
    try {
      execFileSync(process.execPath, ['tools/gen-tokens.mjs'], { env: { ...process.env, GEN_TOKENS_OUT: tmp }, stdio: 'pipe' });
      for (const f of ['look-static.ts', 'tokens.css', 'tokens.ts']) expect(fs.readFileSync(path.join(tmp, f), 'utf8'), f).toBe(fs.readFileSync(path.join('src/lib/generated', f), 'utf8'));
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
  });
  it('the help links keep a plain focus ring too, and a long word in a heading wraps', () => {
    expect(rule('nav a.go:focus-visible')).toContain(`outline-color:${String(theme.plain.text).toLowerCase()}`);
    expect(rule('h1')).toContain('overflow-wrap:anywhere');
  });
});
