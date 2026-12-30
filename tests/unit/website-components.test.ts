// L425 — the website's components and spacing in the Manus screens (WEBSITE_LOOK_PROMPT steps 4–5; DESIGN.md §4–§5).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const phone = fs.readFileSync('src/lib/mockup/Phone.svelte', 'utf8');
const app = fs.readFileSync('src/lib/MockupApp.svelte', 'utf8');
const inv = fs.readFileSync('docs/plan/screen-inventory-2026-11-09.md', 'utf8');
const block = (label: string) => { const a = phone.indexOf(`data-screen-label="${label}`); const b = phone.indexOf('data-screen-label=', a + 20); return phone.slice(a, b < 0 ? undefined : b); };
/** the [data-plain] regions (the composer's heavy-day card): plain by design, like A7 and A8. Since the website-look
 * rebuild these live in the screen COMPONENTS (e.g. ComposerScreen's heavy-day card), not in the generated Phone.svelte,
 * so scan both — the plain guard must still catch an ember/rel/scale leak wherever a [data-plain] region now lives. */
const styleOf = (src: string) => { const i = src.indexOf('<style>'); return i < 0 ? '' : src.slice(i, src.indexOf('</style>', i)); };
// the CSS declarations of every class name used in a region, pulled from the owning file's <style> block, so the plain
// guard sees how a region is actually styled (a component names classes, not inline styles — markup alone is not enough).
const resolvedCss = (region: string, src: string) => {
  const style = styleOf(src);
  const classes = new Set([...region.matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(/\s+/)).filter(Boolean));
  let out = '';
  for (const c of classes) { const re = new RegExp('\\.' + c.replace(/[^a-zA-Z0-9_-]/g, '') + '\\b[^{]*\\{([^}]*)\\}', 'g'); for (let m; (m = re.exec(style)); ) out += m[1] + '\n'; }
  return out;
};
// a [data-plain] region, bare or ="" — with its raw markup AND its resolved class CSS, so the plain assertion catches a leak in either.
const plainRegionsIn = (srcRaw: string) => {
  const src = srcRaw.replace(/<!--[\s\S]*?-->/g, ''); // drop comments so a prose mention of "data-plain" is not matched
  const out: { raw: string; check: string }[] = [];
  for (const mm of src.matchAll(/\sdata-plain(?:="")?[\s>]/g)) { // a real attribute: preceded by whitespace inside a tag
    const at = mm.index!; const open = src.lastIndexOf('<div', at);
    if (open < 0) continue;
    const re = /<div\b|<\/div>/g; re.lastIndex = open; let depth = 0;
    for (let m; (m = re.exec(src)); ) { depth += m[0] === '</div>' ? -1 : 1; if (depth === 0) { const raw = src.slice(open, re.lastIndex); out.push({ raw, check: raw + '\n' + resolvedCss(raw, src) }); break; } }
  }
  return out;
};
const screenSources = fs.readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte')).map((f) => fs.readFileSync(`src/lib/screens/${f}`, 'utf8'));
const plainRegions = [phone, ...screenSources].flatMap(plainRegionsIn);
const plainBlocks = [block('A7 '), block('A8 '), ...plainRegions.map((r) => r.check)];
const outside = [block('A7 '), block('A8 '), ...plainRegions.map((r) => r.raw)].reduce((s, b) => s.replace(b, ''), phone);
const buttons = [...outside.matchAll(/<button\b[^>]*style="([^"]*)"/g)].map((m) => m[1]);

describe('buttons, as on the website', () => {
  it('no pills: no button outside help and crisis keeps an 8–20px corner, unless it is a fixed icon box', () => {
    const pills = buttons.filter((s) => /border-radius:(8|9|1\d|20)px/.test(s) && !(/(^|;)\s*width:\s*\d/.test(s) && /(^|;)\s*(min-)?height:\s*\d/.test(s)));
    expect(pills).toEqual([]);
  });
  it('the primary button: ember fill, on-ember text, 12px uppercase tracked label, 52px tall, 22px sides', () => {
    const prim = buttons.filter((s) => s.includes('background:var(--w-ember)'));
    // R8: rebuilt screens (src/lib/screens) draw their primary buttons with the kit's .lk-btn; counted with the generated
    // ones (same floor of 10), and the .lk-btn rule itself is held to the same five properties.
    const screens = fs.readdirSync('src/lib/screens').filter((f) => f.endsWith('.svelte')).map((f) => fs.readFileSync(`src/lib/screens/${f}`, 'utf8')).join('\n');
    const kitPrim = (screens.match(/class="lk-btn(?: (?:sm|wide|grow))*"/g) ?? []).length;
    expect(prim.length + kitPrim).toBeGreaterThanOrEqual(10);
    const kit = fs.readFileSync('src/lib/look/look.css', 'utf8');
    const lkBtn = kit.slice(kit.indexOf('.lk-btn {'), kit.indexOf('}', kit.indexOf('.lk-btn {')));
    expect(lkBtn).toContain('background: var(--w-ember)');
    expect(lkBtn).toContain('color: var(--w-on-ember)');
    expect(lkBtn).toContain('text-transform: uppercase');
    expect(lkBtn).toContain('calc(12px * var(--lk-a))');
    expect(lkBtn).toContain('min-height: 52px');
    expect(lkBtn).toContain('padding: 10px 22px'); // G118: 10px above and below, seen only when the words need two lines
    for (const s of prim) {
      expect(s).toContain('color:var(--w-on-ember)');
      expect(s).toContain('text-transform:uppercase');
      expect(s).toContain('font-size:calc(12px * var(--access-text, 1))');
      expect(Number(s.match(/min-height:(\d+)px/)?.[1])).toBeGreaterThanOrEqual(52);
      expect(s).toContain('padding-left:22px;padding-right:22px');
    }
  });
  it('a long primary label wraps and the button grows: never cut off (Feaster #12; L429 review)', () => {
    const prim = buttons.filter((s) => s.includes('background:var(--w-ember)'));
    for (const s of prim) {
      expect(s).not.toMatch(/white-space:\s*nowrap|text-overflow|overflow:\s*hidden|(^|;)\s*height:\s*\d/);
    }
  });
  it('touch targets: no word-carrying button under 48px', () => {
    const small = buttons.filter((s) => Number(s.match(/min-height:(\d+)px/)?.[1] ?? 99) < 48 && !(/(^|;)\s*width:\s*\d/.test(s)));
    expect(small).toEqual([]);
  });
});

describe('spacing: the golden-ratio scale', () => {
  it('every gap outside help and crisis is on the scale, none in raw pixels', () => {
    expect(outside).not.toMatch(/(^|[;"])gap:\d+px/);
    expect(outside).toMatch(/gap:var\(--rel-(3xs|2xs|xs|sm|md|lg)\)/);
  });
  it('the scale is defined in em, as on the website', () => {
    const css = fs.readFileSync('src/lib/generated/tokens.css', 'utf8');
    expect(css).toContain('--rel-sm: 0.618em;');
    expect(css).toContain('--rel-xl: 2.618em;');
    expect(css).toContain('--w-ease-house: cubic-bezier(0.16, 1, 0.3, 1);');
  });
});

describe('help and crisis stay plain', () => {
  it('no website button, corner or scale inside A7 or A8', () => {
    expect(plainBlocks.length).toBeGreaterThanOrEqual(3); // A7, A8 and at least the heavy-day card
    for (const b of plainBlocks) {
      expect(b.length, 'a plain region was found').toBeGreaterThan(200);
      // the accent, the golden-ratio scale, the warm lift and the website display/label/hand fonts never reach a plain
      // region (A7/A8 and the heavy-day card stay the phone's own plain look) — checked against the region's resolved CSS,
      // not only its markup, so a class styled with the website look in a <style> block is caught too.
      for (const banned of ['var(--w-ember)', 'var(--rel-', 'var(--lk-lift', 'var(--lk-display)', 'var(--lk-hand)', 'var(--lk-label)']) expect(b, `plain region must not use ${banned}`).not.toContain(banned);
      expect(b, 'plain region must not use the website scale/press animation').not.toMatch(/scale\(/); // the website :active press is scale(.98); legit rotate/translate layout transforms are fine
    }
  });
});

describe('StatusTag on every DEMO ONLY screen', () => {
  it('the ON THE FIRE screens are exactly the inventory\'s DEMO ONLY screens', () => {
    const ids = JSON.parse((app.match(/const ON_THE_FIRE = new Set\((\[[^\]]*\])\)/)?.[1] ?? '[]').replace(/'/g, '"')) as string[];
    // J4: a screen is tagged when its inventory heading says DEMO ONLY, or ON THE FIRE (its own content is still the design's sample)
    const demoOnly = [...inv.matchAll(/^\*\*([A-Z]\d+[a-z]?) [^*]*\*\* · new look · (?:DEMO ONLY|[^\n]*ON THE FIRE)/gm)].map((m) => m[1]).sort();
    expect(demoOnly).toEqual(['A13', 'D3', 'E5']); // and nothing that works is tagged "Not live yet"
    const works = [...inv.matchAll(/^\*\*([A-Z]\d+[a-z]?)[^*]*\*\* · (?:new look|plain) · WORKS/gm)].length;
    expect(works + 1, 'A19 and A21 share one heading: 33 of the 40 screens work (U9: A17, U10: D1, U11: A15, F96: A25)').toBe(33);
    const code: Record<string, string> = { sticker: 'A6', map: 'A13', profile: 'A14', member: 'A15', search: 'A16', saved: 'A17', bigbro: 'A25', session: 'E5', health: 'D1', mod: 'D2', escalation: 'D3' };
    expect(ids.map((i) => code[i]).sort()).toEqual(demoOnly);
    expect(app).toContain('Still cooking. Not live yet.');
  });
});
