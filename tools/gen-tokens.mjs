#!/usr/bin/env node
/**
 * gen-tokens.mjs — generate the ONE tokens module from docs/extracted/tokens.json.
 * Components import from src/lib/generated/tokens.ts / tokens.css and never hardcode hex
 * (enforced by scripts/audit/token-diff.mjs). Interim token authority per CLAUDE.md §1a:
 * the mock-up's own constants, until MCSA_Visual_System_v1.md arrives.
 */
import fs from 'node:fs';
import path from 'node:path';
import { loadPalette } from './palette.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const src = loadPalette(); // tokens.json ⊕ docs/extracted/overrides/tokens.override.json
const outDir = process.env.GEN_TOKENS_OUT || path.join(ROOT, 'src', 'lib', 'generated'); // GEN_TOKENS_OUT: a test regenerates into a temp folder and compares
fs.mkdirSync(outDir, { recursive: true });

/**
 * L149: the website's look. `.phone` carries the theme so staff and native pages are unchanged in this slice. Inside it,
 * the older names (--ink, --white…) follow the theme, so the host panels match. Help and crisis screens stay plain:
 * light, the phone's own fonts, high contrast (operator, 6 Nov).
 */
function themeCss() {
  const theme = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'theme.website.json'), 'utf8'));
  const vars = (k) => theme.map.map((m) => `  --t-${m.name}: ${m[k]};`).join('\n');
  // v2 (10 Nov): every website token too, both modes, for the website's components (buttons, cards, tags)
  const web = (k) => Object.entries(theme.website ?? {}).map(([n, v]) => `  --w-${n}: ${theme[k + 'Departure']?.tokens?.[n] ?? v[k]};`).join('\n') + // the operator's own values where recorded (25 Dec)
    // L425: the website's golden-ratio spacing (DESIGN.md §4, in em so a gap grows with its text) and its house ease (§7)
    (k === 'light' ? '\n' + [['3xs', 0.146], ['2xs', 0.236], ['xs', 0.382], ['sm', 0.618], ['md', 1], ['lg', 1.618], ['xl', 2.618], ['2xl', 4.236], ['3xl', 6.854], ['4xl', 11.09]].map(([n, v]) => `  --rel-${n}: ${v}em;`).join('\n') + '\n  --w-ease-house: cubic-bezier(0.16, 1, 0.3, 1);' : '');
  const old = `  --ink: var(--t-text);\n  --white: var(--t-surface);\n  --paper: var(--t-page);\n  --muted: var(--t-muted);\n  --line: var(--t-line);\n  --accent: var(--t-accent);\n  --tint: var(--t-tint);\n  --wash: var(--t-wash);\n  background: var(--t-page);\n  color: var(--t-text);`;
  // L426: help and crisis keep their own plain palette in both modes (theme.website.json "plain"), never the switch's
  const plainVars = theme.map.map((m) => `  --t-${m.name}: ${theme.plain?.[m.name] ?? m.light};`).join('\n');
  const plainFont =`  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
  color-scheme: light;`;
  const f = fontsCss();
  // R1 (operator, 11 Nov: "my light mode the default and have a clear ready dark mode"): light is the default block,
  // dark the [data-theme="dark"] option. Both are complete palettes; neither inherits from the other.
  // R2: the photo zone (the website's .dark-zone) — type on a photograph is light on a dark scrim in BOTH themes, so
  // these take the website's dark column (words: the 25 Dec cream and light copper) and never change with the switch.
  // G123 (operator, 26 Dec): the screen behind the page takes the page's own colour, so it goes all the way round the help link, and past the
  // top when he pulls the page down. Not behind a help or crisis screen, nor for a layer over one: those keep their plain background.
  const page = theme.map.find((m) => m.name === 'page');
  const has = ':has(.phone:is(.lk-page, .page, [data-screen]):not([data-screen="crisis"], [data-screen="help"]))';
  const root = `html${has} {\n  background: ${page.light};\n}\nhtml[data-theme="dark"]${has} {\n  background: ${page.dark};\n}\n`;
  // the dark pages' warm light starts at the very top, behind the help link, or its edge shows under that link (operator, 26 Dec). It is the
  // same light as look.css's --lk-lamp; look.css then lets a standalone page show it.
  const lamp = theme.darkDeparture ? `html[data-theme="dark"]:has(.phone.lk.lk-page) {\n  background: radial-gradient(130% 340px at 88% -40px, color-mix(in srgb, ${theme.darkDeparture.tokens.ember} 38%, transparent), transparent 72%) no-repeat ${page.dark};\n}\n` : '';
  const zone = ['ink', 'ink-2', 'paper', 'sand', 'glow', 'ember-text'].map((n) => `  --z-${n}: ${((n === 'paper' || n === 'ember-text') && theme.darkDeparture?.tokens?.[n]) || theme.website[n].dark};`).join('\n');
  // operator, 25 Dec: the brighter dark mode never reaches a help surface. The help and crisis screens keep the accents they
  // had, and a plain help card inside a dark screen (the heavy-day card) keeps the website's own dark values, all as before.
  const gone = theme.darkDeparture?.tokens ?? {};
  const was = Object.fromEntries(theme.map.map((m) => { const n = Object.keys(gone).find((k) => gone[k] === m.dark); return [m.name, n ? theme.website[n].dark : m.dark]; }));
  const keepW = Object.keys(gone).map((n) => `  --w-${n}: ${theme.website[n].dark};`).join('\n');
  const keepT = Object.entries(was).map(([n, v]) => `  --t-${n}: ${v};`).join('\n');
  // the same in light: the one brown accent (25 Dec) stays off every help surface
  const keepL = Object.keys(theme.lightDeparture?.tokens ?? {}).map((n) => `  --w-${n}: ${theme.website[n].light};`).join('\n');
  const help = `.phone:is([data-screen="crisis"], [data-screen="help"]), .phone [data-plain] {\n${keepL}\n}\n[data-theme="dark"] .phone:is([data-screen="crisis"], [data-screen="help"]), [data-theme="dark"] .phone [data-plain] {\n${keepW}\n}\n` +
    `[data-theme="dark"] .phone:not([data-screen="crisis"], [data-screen="help"]) [data-plain] {\n${keepT}\n${old.replace(/\n  background:[^\n]*/, '')}\n}\n`;
  // a bar that floats over the page (AppNotice, TourStrip) sits outside .phone: without these it had no background at all (L1111)
  const some = (t) => vars(t).split('\n').filter((l) => /--t-(surface|text|line):/.test(l)).join('\n');
  const float = `.lk-float, .mcsa-doing {\n${some('light')}\n}\n[data-theme="dark"] :is(.lk-float, .mcsa-doing) {\n${some('dark')}\n}\n`;
  // F186: the plain server-drawn pages (plain-page.css) have no .phone round them, so they follow the switch here. A care
  // conversation (data-care) is a crisis surface: it keeps its plain light look in both.
  const plainDark = `[data-theme="dark"]:has(.plain-page:not([data-care])) {\n${Object.entries({ ink: 'text', white: 'surface', paper: 'page', muted: 'muted', line: 'line', accent: 'accent', tint: 'tint', wash: 'wash' }).map(([v, n]) => `  --${v}: ${theme.map.find((m) => m.name === n).dark};`).join('\n')}\n  color-scheme: dark;\n}\n`;
  return `${f.faces}.phone {\n${vars('light')}\n${web('light')}\n${zone}\n${old}\n${f.body}\n  color-scheme: light;\n}\n[data-theme="dark"] .phone {\n${vars('dark')}\n${web('dark')}\n  color-scheme: dark;\n}\n${float}${root}${lamp}${help}${f.themed}.phone[data-screen="crisis"], .phone[data-screen="help"] {\n${plainVars}\n${plainFont}\n}\n.phone[data-screen="help"] {\n${plainVars}\n${plainFont}\n}\n[data-plain]:not(.phone [data-plain]) {\n${plainVars}\n${plainFont}\n  background: var(--t-surface);\n  color: var(--t-text);\n}\n${plainDark}`;
  // ^ session B (11 Nov): [data-plain] on native pages (the /journal heavy-day card) takes the same plain palette as A7/A8,
  //   never theme-switched (emitted last, after the dark block).
}

/**
 * L182: the website's typefaces (config/fonts.v0.json; operator 6 Nov and 9 Nov). Served by the app itself, never a
 * font host. Titles and labels are picked out of the generated screens by their own markup, and every such rule
 * excludes the help and crisis screens, which keep the phone's own fonts (the .phone[data-screen] rule below also
 * resets the body font there).
 */
function fontsCss() {
  const rec = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'fonts.v0.json'), 'utf8'));
  const faces = rec.files.map((x) => `@font-face {\n  font-family: "${x.family}";\n  src: url("/fonts/${x.file}") format("woff2");\n  font-weight: ${x.weight};\n  font-style: ${x.style ?? 'normal'};\n  font-display: swap;\n}\n`).join('');
  const themed = ':not([data-screen="crisis"]):not([data-screen="help"])';
  return {
    faces,
    body: `  font-family: "DM Sans", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`,
    themed:
      // an uppercase label that is also marked as a heading ("Recent searches", A16) stays a label (review of L182)
      `.phone${themed} [role="heading"][aria-level="1"]:not([style*="text-transform:uppercase"]) {\n  font-family: "Cormorant Garamond", Georgia, serif;\n  font-synthesis: none;\n}\n` +
      `.phone${themed} [style*="text-transform:uppercase"] {\n  font-family: "Montserrat", "DM Sans", sans-serif;\n}\n` +
      // crisis wording inside a themed screen (the composer's distress card, marked by tools/convert-mockup.mjs) stays
      // plain; !important so no title or label rule above can win inside it
      `.phone [data-plain], .phone [data-plain] * {\n  font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif !important;\n}\n`
  };
}

const palette = src.palette; // { INK, MUTED, LINE, ACCENT, TINT, WASH, PAPER }
const moods = src.moods; // [{ id, label, color, mouthH, mouthT }]

const prov = src.provenance ? `// Overrides applied: ${src.provenance}\n` : '';
const ts = `// GENERATED by tools/gen-tokens.mjs from docs/extracted/tokens.json — do not edit.
${prov}// ⟦NEEDS-SOURCE: awaiting MCSA_Visual_System_v1.md — mock-up constants are the interim authority (CLAUDE.md §1a)⟧
export const palette = ${JSON.stringify(palette, null, 2)} as const;

export const moods = ${JSON.stringify(moods, null, 2)} as const;

export type MoodId = (typeof moods)[number]['id'];
export const WHITE = '#fff' as const;
`;

const css = `/* GENERATED by tools/gen-tokens.mjs from docs/extracted/tokens.json — do not edit. */
${src.provenance ? `/* Overrides applied: ${src.provenance} */\n` : ''}:root {
${Object.entries(palette).map(([k, v]) => `  --${k.toLowerCase()}: ${v};`).join('\n')}
${moods.map((m) => `  --mood-${m.id}: ${m.color};`).join('\n')}
  --white: #fff;
}
${themeCss()}`;

fs.writeFileSync(path.join(outDir, 'tokens.ts'), ts);
fs.writeFileSync(path.join(outDir, 'tokens.css'), css);

/**
 * K1 (operator, 29 Nov: "speed up the website look"; the staff refusal page: "Website look, 5 languages"). The website
 * look for a page the SERVER builds as a string: no script, one style block allowed by its hash (src/lib/server/staff-gate.ts).
 * It styles that page's own markup (body, main, nav, section, h1, p, a.go, .note) from the same theme file as the app,
 * so no colour is retyped. Light only: with no script the page cannot read the theme he chose on his phone, and light is
 * the app's default. The help links (in nav) stay plain: the plain palette and the system font, like every help surface.
 * The two faces come from the app's own /fonts (allow them with LOOK_STATIC_CSP_FONT_SRC); without that the page falls
 * back to Georgia and the system font and is still complete.
 */
function staticLook() {
  const theme = JSON.parse(fs.readFileSync(path.join(ROOT, 'docs', 'extracted', 'overrides', 'theme.website.json'), 'utf8'));
  const t = Object.fromEntries(theme.map.map((m) => [m.name, String(m.light).toLowerCase()]));
  const w = Object.fromEntries(Object.entries(theme.website).map(([n, v]) => [n, String(v.light).toLowerCase()]));
  const plain = Object.fromEntries(Object.entries(theme.plain).filter(([k]) => k !== 'why').map(([k, v]) => [k, String(v).toLowerCase()]));
  const fonts = JSON.parse(fs.readFileSync(path.join(ROOT, 'config', 'fonts.v0.json'), 'utf8'));
  const face = (family) => {
    const x = (fonts.files ?? []).find((f) => f.family === family);
    if (!x) throw new Error(`gen-tokens: config/fonts.v0.json has no "${family}" (the static look needs it)`);
    return `@font-face{font-family:"${x.family}";src:url("/fonts/${x.file}") format("woff2");font-weight:${x.weight};font-style:normal;font-display:swap}`;
  };
  const sys = 'system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  const lift = `0 1px 2px color-mix(in srgb,${w['copper-deep']} 8%,transparent),0 10px 30px -14px color-mix(in srgb,${w['copper-deep']} 30%,transparent)`;
  const cssText = face('DM Sans') + face('Cormorant Garamond') +
    `body{margin:0;padding:16px;background:${t.page};color:${t.text};font-family:"DM Sans",${sys};line-height:1.5}` +
    `main{max-width:40rem;margin:0 auto}` +
    `nav p{margin:0 0 8px}` +
    `nav a.go{display:flex;align-items:center;min-height:48px;padding:6px 14px;box-sizing:border-box;border:2px solid ${plain.text};border-radius:3px;background:${plain.surface};color:${plain.text};font-family:${sys};font-weight:700;text-decoration:none}` +
    `section{margin-top:16px;padding:22px 20px;border-radius:3px;background:${t.surface};box-shadow:${lift}}` +
    `h1{margin:0 0 10px;font:500 1.9rem/1.15 "Cormorant Garamond",Georgia,serif;font-synthesis:none;overflow-wrap:anywhere}` +
    `p{margin:0 0 10px}` +
    `section a.go{display:inline-flex;align-items:center;justify-content:center;min-height:52px;margin-top:6px;padding:0 22px;border-radius:3px;background:${t.text};color:${t.surface};font-weight:600;text-decoration:none}` +
    `a.go:focus-visible{outline:3px solid ${w.ember};outline-offset:3px}` +
    `nav a.go:focus-visible{outline-color:${plain.text}}` + // review (J6): the help links' ring stays plain too, never the accent

    `.note{color:${t.muted};font-size:.9rem}` +
    `main>.note{margin:14px 4px 0}`;
  return `// GENERATED by tools/gen-tokens.mjs from docs/extracted/overrides/theme.website.json and config/fonts.v0.json — do not edit.
// K1: the website look for a script-less, server-built page (the staff refusal page). Use it as the page's ONE style
// block; hash that block for style-src, and add LOOK_STATIC_CSP_FONT_SRC to the page's policy so its two faces may load.
export const LOOK_STATIC_CSS = ${JSON.stringify(cssText)};
export const LOOK_STATIC_CSP_FONT_SRC = "font-src 'self'";
`;
}
fs.writeFileSync(path.join(outDir, 'look-static.ts'), staticLook());
console.log(`OK: tokens module generated (${Object.keys(palette).length} palette + ${moods.length} mood colours${src.superseded.length ? `; ${src.superseded.length} override(s) applied` : ''})`);
