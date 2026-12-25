// §1 welcome part 2, Gemini batch 04 part 1 (reviewed 19 Dec 2026): onboarding-part2.js (the heavy-words check through the
// app's one pre-sort, the handle format check) and static guards over N99 and N100. N2, N3, N98, ON-15 and ON-18 went with
// their dropped screens.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import lexicon from '../../config/lexicon.v1.json';
import { presortWith } from '../../src/lib/lexicon.js';
import { hasHeavyWordsInText, validateHandle } from '../../src/lib/onboarding-part2.js';

const PAGES = ['src/routes/welcome/walkout/+page.svelte', 'src/routes/welcome/card/+page.svelte'] as const;

/** Static guards over the kept page files (they check what they grep for; behaviour is in the cases above). */
function guard(files: readonly string[]) {
  for (const file of files) {
    const src = fs.readFileSync(file, 'utf8');
    const markup = src.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '');
    // HelpLink first, outside <main>
    expect(markup.indexOf('<HelpLink'), `${file}: HelpLink`).toBeGreaterThanOrEqual(0);
    expect(markup.indexOf('<HelpLink'), `${file}: HelpLink before main`).toBeLessThan(markup.indexOf('<main'));
    expect(src, `${file}: screen code`).toMatch(/<main[^>]*data-screen-code="[A-Z0-9-]+"/);
    // no raw HTML, no colour values, no gradients/blur, no logging, no typed numbers, no Crisis-team components
    expect(src).not.toMatch(/\{@html|innerHTML|console\./);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b|rgba?\(|hsla?\(/);
    expect(src).not.toMatch(/gradient\(|blur\(/);
    expect(src).not.toMatch(/tel:|wa\.me|\d{3}[\s-]?\d{3}[\s-]?\d{3,4}/);
    expect(src).not.toMatch(/PlainNumbersBlock|QuickExitButton|GrootmanWorryCard|\$lib\/components\//);
    expect(src).not.toMatch(/sessionStorage/);
  }
}

describe('onboarding-part2.js', () => {
  it('agrees with the app pre-sort on every lexicon phrase (it is the same function)', () => {
    for (const cat of Object.values(lexicon.categories)) {
      for (const phrase of cat.en) {
        expect(hasHeavyWordsInText(`well ${phrase} today`), phrase).toBe(true);
        expect(presortWith(lexicon, `well ${phrase} today`).categories.length).toBeGreaterThan(0);
      }
    }
    expect(hasHeavyWordsInText('Morning run with the crew')).toBe(false);
    expect(hasHeavyWordsInText('')).toBe(false);
    expect(hasHeavyWordsInText(42)).toBe(false);
  });

  it('checks a handle format and never throws', () => {
    expect(validateHandle('Sipho_88')).toEqual({ ok: true, handle: 'Sipho_88', heavyWords: false });
    expect(validateHandle('  ab ')).toEqual({ ok: false, reason: 'too_short' });
    expect(validateHandle('a'.repeat(25))).toEqual({ ok: false, reason: 'too_long' });
    expect(validateHandle('<script>')).toEqual({ ok: false, reason: 'invalid_chars' });
    expect(validateHandle(null)).toEqual({ ok: false, reason: 'empty' });
  });
});

describe('static guards: N99, N100', () => {
  it('keeps help first and no forbidden patterns; nothing stored; no fake "shared" claim', () => {
    guard(PAGES);
    for (const f of PAGES) expect(fs.readFileSync(f, 'utf8'), f).not.toMatch(/localStorage|toast\(/);
    const card = fs.readFileSync('src/routes/welcome/card/+page.svelte', 'utf8');
    expect(card).toMatch(/copy\.notConnectedNote/);
    expect(card).not.toMatch(/fetch\(/);
  });
});
