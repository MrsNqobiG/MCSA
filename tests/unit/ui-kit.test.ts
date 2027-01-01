// K1 (operator 13 Dec: "add all five … on brand … it cannot be obvious that we used free things"). Guards that travel
// with the kit: the libraries are reached only through src/lib/look/kit (so the look can't leak a default style or a
// second icon set), help and crisis never use the kit (LOCKED: plain), the kit keeps the look's rules, and the icon
// data matches a fresh generator run.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { build, parse } from '../../tools/gen-ui-icons.mjs';

const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name).split(path.sep).join('/')]));
const code = walk('src').filter((f) => /\.(svelte|ts|js)$/.test(f));
const read = (f: string) => fs.readFileSync(f, 'utf8');
const KIT = 'src/lib/look/kit/';
const kitFiles = walk(KIT);

describe('the libraries are reached only through the kit', () => {
  it('a piece of the kit that no saved page uses is not in the list every page imports: each phone would save it (L1124)', () => {
    const list = read(KIT + 'index.js'), named = [...list.matchAll(/default as (\w+)/g)].map((m) => m[1]);
    expect(named.length).toBeGreaterThan(5);
    const pages = code.filter((f) => !f.startsWith('src/routes/showcase/')).map(read).flatMap((t) => t.match(/import \{[^}]*\} from '\$lib\/look\/kit\/index\.js'/g) ?? []).join('\n');
    expect(named.filter((n) => !new RegExp(`\\b${n}\\b`).test(pages))).toEqual([]);
  });
  const LIBS = /from\s+['"](bits-ui|sveltekit-superforms(\/[\w-]+)?|@internationalized\/date|lucide-static)['"]/;
  for (const f of code) {
    if (f.startsWith(KIT) || f === 'src/lib/server/forms.ts') continue;
    it(`${f}: no direct library import`, () => expect(read(f)).not.toMatch(LIBS));
  }
  it('lucide-static is never imported by app code (icons come as generated data)', () => {
    for (const f of code) expect(read(f), f).not.toMatch(/(from|import)\s*\(?\s*['"]lucide-static/);
  });
  it('web-push and faker never reach client code', () => {
    for (const f of code) if (!f.startsWith('src/lib/server/')) expect(read(f), f).not.toMatch(/from\s+['"](web-push|@faker-js\/faker)['"]/);
  });
});

describe('help and crisis stay plain (LOCKED)', () => {
  const plain = code.filter((f) => /routes\/help|crisis|heavy-day|EscalationScreen/i.test(f));
  it('there are plain files to check', () => expect(plain.length).toBeGreaterThan(0));
  for (const f of plain) it(`${f}: never uses the kit`, () => expect(read(f)).not.toMatch(/look\/kit|bits-ui|superforms/));
});

describe('the kit keeps the look rules', () => {
  for (const f of kitFiles) {
    const s = read(f);
    it(`${f}: no colour typed by hand, no blur, no raw HTML`, () => {
      expect(s).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(s).not.toMatch(/rgba?\(|hsla?\(/);
      expect(s).not.toMatch(/backdrop-filter|blur\(/);
      expect(s).not.toContain('{@html');
    });
    it(`${f}: every font size follows his text-size setting`, () => {
      for (const m of s.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${f}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--(lk-a|access-text)/);
    });
  }
  it('every motion sits behind reduced-motion and never runs in Battery saver or Calm screen', () => {
    const css = read(`${KIT}kit.css`);
    const media = css.indexOf('@media (prefers-reduced-motion: no-preference)');
    expect(media).toBeGreaterThan(0);
    expect(css.slice(0, media)).not.toMatch(/transition|animation/);
    for (const line of css.slice(media).split('\n').filter((l) => /transition/.test(l))) expect(line).toMatch(/data-access-calm/);
    expect(css).not.toMatch(/@keyframes/);
  });
  it('every kit target is at least 48px tall', () => {
    const css = read(`${KIT}kit.css`);
    for (const m of css.matchAll(/min-height:\s*(\d+)px/g)) expect(Number(m[1])).toBeGreaterThanOrEqual(48);
  });
});

describe('kit layers keep the look when moved to <body> (defects found 13 Dec)', () => {
  // the tokens are scoped to .phone; a portalled sheet lost every colour until its box carried "phone lk lk-layer"
  for (const f of kitFiles.filter((x) => x.endsWith('.svelte'))) {
    const s = read(f);
    if (s.includes('{@attach layer(')) it(`${f}: what moves to <body> is a "phone lk lk-layer" box`, () => expect(s).toMatch(/<div class="phone lk lk-layer">/));
    if (!s.includes('.Portal>')) continue;
    it(`${f}: every portal opens a "phone lk lk-layer" box`, () => {
      const portals = s.split(/\.Portal>/).length - 1;
      expect((s.match(/class="phone lk lk-layer/g) ?? []).length * 2).toBeGreaterThanOrEqual(portals);
    });
  }
  it('the toaster outranks the layer reset, so it sits above the tab bar, not off-screen', () => {
    // `.lk.lk-layer { inset: auto }` once beat `.lk-toasts { bottom: … }` and pinned the toasts below the page
    expect(read(`${KIT}kit.css`)).toMatch(/\.lk\.lk-layer\.lk-toasts \{ position: fixed;[^}]*bottom: calc\(/);
  });
  it('a kit scrim never covers the help link (LOCKED: help reachable from anywhere)', () => {
    const css = read(`${KIT}kit.css`);
    expect(css).toMatch(/body:has\(\.lk-layer \.lk-scrimbg\) \.help-link \{ position: relative; z-index: 64; pointer-events: auto; \}/);
    expect(css).toMatch(/body:has\(\.lk-layer \.lk-scrimbg\) \.help-first \{ z-index: 64; pointer-events: auto; \}/);
  });
});

describe('kit icons', () => {
  it('icons.extra.js matches a fresh generator run', () => expect(read('src/lib/look/icons.extra.js')).toBe(build()));
  it('no map pin (A13: province counts only) and no camera, image or video', () => {
    const cfg = JSON.parse(read('config/ui-icons.v0.json'));
    for (const n of cfg.icons) expect(n).not.toMatch(/pin|camera|image|video/);
  });
  it('the parser refuses anything but plain shapes and currentColor fills', () => {
    expect(() => parse('<script x="1"/>')).toThrow();
    expect(() => parse('<path d="M0 0" onload="x"/>')).toThrow();
    expect(() => parse('<circle cx="1" cy="1" r="1" fill="red"/>')).toThrow();
    expect(parse('<path d="M0 0"/>')).toEqual([['path', { d: 'M0 0' }]]);
  });
});
