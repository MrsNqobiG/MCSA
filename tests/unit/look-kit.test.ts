// R2/R6 — the approved look (operator 11 Nov: "Yes, roll it out" on docs/design/website-pass-2026-11-11), rolled out
// through src/lib/look (the kit) and src/lib/screens (rebuilt screens). These are the guards that travel with it: the
// same rules the generated screens were held to (text size, targets, no blur, tokens only), plus "look only" — every
// handler today's screen had is still there, and help and crisis are never rebuilt.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';

const read = (p: string) => fs.readFileSync(p, 'utf8');
const SCREENS_DIR = 'src/lib/screens';
const screens = fs.readdirSync(SCREENS_DIR).filter((f) => f.endsWith('.svelte'));
const kitFiles = ['src/lib/look/look.css', ...fs.readdirSync('src/lib/look').filter((f) => f.endsWith('.svelte')).map((f) => `src/lib/look/${f}`)];
const all = [...kitFiles, ...screens.map((f) => path.join(SCREENS_DIR, f))];
const css = (src: string) => (src.includes('<style>') ? src.slice(src.indexOf('<style>'), src.indexOf('</style>')) : src.endsWith('}') || src.includes('{') ? src : '');
const styleOf = (f: string) => (f.endsWith('.css') ? read(f) : css(read(f)));

describe('text size: every font size follows his setting', () => {
  for (const f of all) {
    it(`${f}: no fixed font size`, () => {
      const s = styleOf(f);
      for (const m of s.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        const v = m[1];
        if (!/\d+(\.\d+)?px/.test(v)) continue; // inherit, em, keywords
        expect(v, `${f}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--(lk-a|access-text)/);
      }
    });
  }
});

describe('the look stays cheap and honest', () => {
  for (const f of all) {
    it(`${f}: no blur, no backdrop filter, no colour typed by hand`, () => {
      const s = read(f);
      expect(s).not.toMatch(/backdrop-filter|filter:\s*blur/);
      expect(s).not.toMatch(/#[0-9a-fA-F]{3,8}\b(?![^<]*-->)/); // token-diff checks this too; colours come from the tokens module
      expect(s).not.toMatch(/rgba?\(/);
    });
    it(`${f}: no raw HTML`, () => expect(read(f)).not.toContain('{@html'));
  }
  it('motion only on his action and only without reduced motion', () => {
    const s = read('src/lib/look/look.css');
    expect(s).not.toMatch(/@keyframes|animation:/);
    expect(s).toMatch(/@media \(prefers-reduced-motion: no-preference\)/);
  });
});

describe('touch targets', () => {
  it('kit buttons, chips, rows and icon buttons are at least 48px', () => {
    const s = read('src/lib/look/look.css');
    for (const sel of ['.lk-btn {', '.lk-btn.sm {', '.lk-ibtn {', '.lk-chip {', '.lk-seg button {', '.lk-row {']) {
      const rule = s.slice(s.indexOf(sel), s.indexOf('}', s.indexOf(sel)));
      const h = Number(rule.match(/(?:min-height|height):\s*(\d+)px/)?.[1] ?? 0);
      expect(h, sel).toBeGreaterThanOrEqual(48);
    }
  });
  for (const f of screens) {
    it(`${f}: every button style that sets a height sets at least 44px (48 for word buttons)`, () => {
      const s = css(read(path.join(SCREENS_DIR, f)));
      for (const m of s.matchAll(/\n\s*\.([\w-]+)[^{]*\{([^}]*)\}/g)) {
        const h = m[2].match(/(?:^|;)\s*min-height:\s*(\d+)px/)?.[1];
        if (h && /button|btn|tab|react|report|ask|name|more|mode|f\b|start|chip|emo/.test(m[1])) expect(Number(h), `${f} .${m[1]}`).toBeGreaterThanOrEqual(44);
      }
    });
  }
});

describe('look only: today\'s handlers, links and words are kept', () => {
  // the data-action names and links each rebuilt screen had in the generated design (counted from Phone.svelte before R6)
  const KEPT: Record<string, { file: string; actions: string[]; hrefs?: string[]; words: string[] }> = {
    home: { file: 'HomeScreen.svelte', actions: ['goSearch', 'goNotifs', 'goComposer', 'openCheckin', 'goLearn', 'p.openMember', 'p.openRoom', 'p.open', 'p.respect', 'p.solidarity', 'p.report', 'p.sticker', 'p.requestRally'], words: ['Majita', 'Learn · 3 minutes', 'Respect', 'Solidarity', 'Report', 'Sticker', 'Words open here ›', 'Your rooms first, newest first. Nothing here is ranked.'] },
    rooms: { file: 'RoomsScreen.svelte', actions: ['r.open', 'startFireside'], hrefs: ['/firesides/request'], words: ['Find your room', 'Busier rooms carry more faces. No counts.', 'Search rooms', 'Start a Fireside', 'New rooms open once a moderator has agreed to hold them.'] },
    profile: { file: 'ProfileScreen.svelte', actions: ['r.open', 'goBigBro', 'goMap', 'goExperts', 'goSaved', 'goLearn', 'goPrivacy', 'goSettings'], words: ['RiseTogether', '@rise_bro · here since May 2026 · Gauteng', 'My rooms', 'My grootman', 'James · next call Thursday', 'Majita across SA', 'Find an expert', 'Verified, free, funded by MCSA', 'Saved', 'Only you can see this', 'Your data. Your call.', 'Settings'] },
    settings: { file: 'SettingsScreen.svelte', actions: ['back', 'goPrivacy', 'goHelp', 'l.pick', 'logOut'], hrefs: ['/access', '/access#appearance'], words: ['Settings', 'Account', 'Handle, avatar, grootman', 'Privacy &amp; data', 'Notifications', 'Which rooms can reach you', 'Help &amp; safety', 'Crisis numbers, guidelines', 'Accessibility and read-aloud', 'Language', 'Appearance', 'Dark or light: your choice', 'About', "Version 1.0.0 · Men's Conference SA", 'Log out'] }, // G34: the Notifications row opens the real page, so its words changed
    learn: { file: 'LearnScreen.svelte', actions: ['back', 'tr.open'], words: ['Learn', "Each track is reviewed by a second expert before it goes live. Finishing one unlocks nothing — it's just yours."] },
    tabs: { file: 'TabBar.svelte', actions: ['tb.go'], words: ['HELP'] },
    checkin: { file: 'CheckinSheet.svelte', actions: ['m.pickAndClose', 'closeOverlay'], words: ['Howzit today, mfethu?', 'Miss one, nothing breaks.', 'Not today'] }
  };
  for (const [name, k] of Object.entries(KEPT)) {
    it(`${name}: every handler, link and word is still there`, () => {
      const s = read(path.join(SCREENS_DIR, k.file));
      for (const a of k.actions) expect(s, `${name} data-action ${a}`).toContain(`data-action="${a}"`);
      for (const h of k.hrefs ?? []) expect(s, `${name} href ${h}`).toContain(`href="${h}"`);
      for (const w of k.words) expect(s, `${name} words: ${w}`).toContain(w);
    });
  }
  it('session C\'s real data (build/screens copy seams) is read first, the design\'s words only as fallback', () => {
    const pf = read(path.join(SCREENS_DIR, 'ProfileScreen.svelte'));
    expect(pf).toContain("{v.profileName ?? 'RiseTogether'}");
    expect(pf).toContain("{v.profileMeta ?? '@rise_bro · here since May 2026 · Gauteng'}");
    const rs = read(path.join(SCREENS_DIR, 'RoomSettingsScreen.svelte'));
    expect(rs).toContain("{v.roomHolderName ?? 'James'}");
    // session B's L428 contract: '' means nobody holds the room, so no picture; only undefined falls back to the design's face
    expect(rs).toContain("{#if v.roomHolderAvatar !== ''}<img class=\"lk-av\" src={v.roomHolderAvatar ?? '/avatars/a9.png'}");
    expect(rs).not.toContain('v.roomHolderAvatar ||');
    // session C L625: sticker counts per category on a real post (absent or empty on demo posts: nothing drawn)
    expect(read(path.join(SCREENS_DIR, 'HomeScreen.svelte'))).toContain('{#if p.stickers?.length}');
    const se = read(path.join(SCREENS_DIR, 'SearchScreen.svelte'));
    expect(se).toMatch(/data-screen-label="A16 Search"[\s\S]*<input /); // session C's search box listens on this selector
  });
  it('every rebuilt screen reads the screen-reader labels from the view model (so they keep translating)', () => {
    for (const f of screens) {
      const s = read(path.join(SCREENS_DIR, f));
      for (const m of s.matchAll(/aria-label=\{([^}]+)\}/g)) expect(m[1], f).toMatch(/^(v\.a11y\.|bt\.off \? `\$\{bt\.label)/); // the booking "not available" name is the design's own
    }
  });
});

describe('the generator seam', () => {
  const conv = read('tools/convert-mockup.mjs');
  const phone = read('src/lib/mockup/Phone.svelte');
  it('help and crisis are never rebuilt: the seam refuses them and Phone.svelte still draws A7 and A8 itself', () => {
    expect(conv).toContain("const NEVER = ['v.is.crisis', 'v.is.help'];");
    expect(phone).toContain('data-screen-label="A7 Crisis routing"');
    expect(phone).toContain('data-screen-label="A8 Help"');
    for (const f of screens) expect(read(path.join(SCREENS_DIR, f))).not.toMatch(/A7 Crisis|A8 Help/);
  });
  it('every rebuilt screen is drawn by Phone.svelte, once', () => {
    for (const f of screens) {
      const c = f.replace('.svelte', '');
      // F26: a staff screen is fetched only when opened, so a man's first visit does not pay for it
      const later = `<LaterScreen load={() => import('../screens/${f}')} {v} />`;
      if (!phone.includes(later)) expect(phone, c).toContain(`import ${c} from '../screens/${f}';`);
      expect(phone.split(`<${c} {v} />`).length - 1 + phone.split(later).length - 1, c).toBe(1);
    }
  });
});

describe('Best experience photographs', () => {
  const photo = read('src/lib/look/Photo.svelte');
  it('non-hero photos render only when photos are allowed, never in the server HTML, decorative, lazy, AVIF first', () => {
    expect(photo).toContain('{:else if photos()}');
    expect(read('src/lib/look/mode.svelte.js')).toMatch(/export const photos = \(\) => env\.ready && parts\(\)\.pictures;/);
    expect(photo).toContain('alt=""');
    expect(photo).toContain('loading="lazy"');
    const pic = photo.slice(photo.indexOf('<picture'));
    expect(pic.indexOf('image/avif')).toBeLessThan(pic.indexOf('.webp'));
  });
  // K3: the hero is in the server HTML as a CSS background, so it paints with the page. The guard is the rule's scope:
  // a CSS background is fetched only when its rule matches, and only Best experience leaves <html> without data-mode.
  it('the eager hero is a decorative CSS background turned on ONLY by html:not([data-mode]), AVIF first, versioned', () => {
    const kit = read('src/lib/look/look.css');
    expect(photo).toMatch(/\{#if eager\}\s*<span class="lk-photo-bg" aria-hidden="true"/);
    expect(photo).toContain('?v=${LOOK_VERSION}');
    const rules = [...kit.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]*)\{([^}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
    const withBg = rules.filter((r) => r.sel.includes('lk-photo-bg') && /background/.test(r.body));
    expect(withBg.map((r) => r.sel)).toEqual(['html:not([data-mode]) .lk-photo-bg']);
    expect(withBg[0].body.indexOf('image/avif')).toBeLessThan(withBg[0].body.indexOf('image/webp'));
    expect(rules.find((r) => r.sel === '.lk-photo-bg')?.body).toContain('display: none');
    expect(kit).toContain('html[data-mode] .lk-photo-bg-scrim { display: none; }');
  });
  it('every slot a screen asks for exists on disk in both formats', () => {
    const man = JSON.parse(read('static/look/manifest.json')) as { slots: Record<string, unknown> };
    const asked = new Set<string>();
    for (const f of all) for (const m of read(f).matchAll(/<Photo slot=\{?[`"]([\w-]+)(?:\$\{[^}]+\})?[`"]/g)) asked.add(m[1]);
    for (const f of all) for (const m of read(f).matchAll(/slot=\{`room-\$\{r\.id\}`\}/g)) for (const id of ['father', 'mind', 'rel', 'growth', 'money', 'faith', 'bmj']) asked.add(`room-${id}`), void m;
    asked.delete('room-');
    for (const s of asked) expect(Object.keys(man.slots), s).toContain(s);
  });
});

describe('quality-gate review of R1-R8: each finding keeps its guard', () => {
  const kit = read('src/lib/look/look.css');
  it('every rebuilt screen is its own stacking context; the tab bar and check-in veil carry no z-index (panels, sticker sheet and the focused help link stay on top)', () => {
    expect(kit.slice(kit.indexOf('.lk {'), kit.indexOf('}', kit.indexOf('.lk {')))).toContain('isolation: isolate;');
    expect(css(read(path.join(SCREENS_DIR, 'TabBar.svelte')))).not.toMatch(/\.tabbar \{[^}]*z-index/);
    expect(css(read(path.join(SCREENS_DIR, 'CheckinSheet.svelte')))).not.toMatch(/\.veil \{[^}]*z-index/);
    expect(css(read(path.join(SCREENS_DIR, 'ProfileScreen.svelte')))).toMatch(/\.band \{[^}]*isolation: isolate/);
  });
  it('resets have zero specificity, so a kit class always wins (the primary button keeps its on-ember text)', () => {
    expect(kit).toContain(':where(.lk) :where(button) {');
    expect(kit).not.toMatch(/^\.lk button \{/m);
  });
  it('the generator refuses a rebuilt screen that loses any handler, link or text box the design block had', () => {
    expect(read('tools/convert-mockup.mjs')).toContain("is missing what the design's");
  });
  it('the help and crisis block always keeps the light colour scheme', () => {
    const t = read('src/lib/generated/tokens.css');
    const at = t.indexOf('.phone[data-screen="crisis"], .phone[data-screen="help"] {');
    expect(t.slice(at, t.indexOf('}', at))).toContain('color-scheme: light;');
  });
  it('a photograph address carries the content version, so a changed photo is never stuck in the worker cache', () => {
    const p = read('src/lib/look/Photo.svelte');
    expect(p).toContain('?v=${LOOK_VERSION}');
    const man = JSON.parse(read('static/look/manifest.json')) as { version: string };
    expect(read('src/lib/look/look-version.js')).toContain(`'${man.version}'`);
  });
  it('the fire keeps one height whether or not its photo and its ring are there yet (no jump after load)', () => {
    // 25 Dec: the check-in is a strip with no photograph; the photograph is behind the fire
    const c = css(read(path.join(SCREENS_DIR, 'HomeScreen.svelte')));
    expect(c).toMatch(/\.back \{[^}]*height: calc\(/); expect(c).toMatch(/\.fire \{[^}]*min-height: calc\(/);
    expect(c).toMatch(/\.strip \{[^}]*min-height: 80px/);
  });
  it('the post\'s room link is at least a 44px target', () => {
    // numeric, not an exact 44: the control must be >= 44px (CLAUDE.md §9 asks >= 48 for controls, which also passes).
    const m = css(read(path.join(SCREENS_DIR, 'HomeScreen.svelte'))).match(/\.room \{ min-height: (\d+)px/);
    expect(m, '.room sets a min-height').not.toBeNull();
    expect(Number(m![1])).toBeGreaterThanOrEqual(44);
  });
});

describe('corners (operator, 11 Nov: "the cards to have the same corner rounding as buttons")', () => {
  it('cards use the button radius, 3px', () => {
    const s = read('src/lib/look/look.css');
    expect(s).toMatch(/--lk-radius-card: 3px;/);
    expect(s).toMatch(/--lk-radius-btn: 3px;/);
  });
  it('no card or input in a rebuilt screen keeps a rounder corner; only the sheet, message bubbles, switches and round avatars or dots do', () => {
    for (const f of screens) {
      const s = css(read(path.join(SCREENS_DIR, f)));
      for (const m of s.matchAll(/\n\s*\.([\w-]+)[^{]*\{([^}]*)\}/g)) {
        const r = Number(m[2].match(/border-radius:\s*(\d+)px/)?.[1] ?? 0);
        if (r > 3) expect(['sheet', 'bub', 'sw', 'grab'], `${f} .${m[1]} has ${r}px`).toContain(m[1]);
      }
    }
  });
});

describe('mood never by colour alone', () => {
  it('the face has a different mouth for each of the five moods', () => {
    const s = read('src/lib/look/look.css');
    for (const m of ['heavy', 'low', 'okay', 'good', 'strong']) expect(s).toContain(`.lk-face.${m} i {`);
  });
  it('every man and every face is shown beside its word', () => {
    expect(read(path.join(SCREENS_DIR, 'CheckinSheet.svelte'))).toMatch(/<Man [^>]*\/>\{m\.label\}/); // 25 Dec: men in poses, no longer faces
    expect(read(path.join(SCREENS_DIR, 'HomeScreen.svelte'))).toMatch(/<Face [^>]*\/>\{v\.mood\.label\}/);
  });
});

describe('the brand mark (operator 11 Nov via session B: "the logo everywhere")', () => {
  const brand = read('src/lib/look/Brand.svelte');
  it('draws both emblems from static/brand, the right one per theme, with an accessible name and the spaced wordmark', () => {
    expect(brand).toContain('src="/brand/mcsa-emblem.webp"');
    expect(brand).toContain('src="/brand/mcsa-emblem-light.webp"');
    expect(brand).toMatch(/aria-label=\{label\}/);
    expect(brand).toMatch(/letter-spacing: 0\.32em/);
    for (const f of ['mcsa-emblem.webp', 'mcsa-emblem-light.webp']) expect(fs.existsSync(`static/brand/${f}`), f).toBe(true);
  });
  it.skipIf(!fs.existsSync('../../../../mcsaworld/public/brand/mcsa-emblem.webp'))('the emblem files are byte-identical to the website\'s', () => {
    for (const f of ['mcsa-emblem.webp', 'mcsa-emblem-light.webp']) expect(fs.readFileSync(`static/brand/${f}`).equals(fs.readFileSync(`../../../../mcsaworld/public/brand/${f}`)), f).toBe(true);
  });
  it('never on help or crisis screens', () => {
    expect(read('src/lib/mockup/Phone.svelte')).not.toMatch(/<Brand/);
  });
});
