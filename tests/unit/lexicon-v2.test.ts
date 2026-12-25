import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { harness } from './wire-screens.test';
import { presortWith } from '../../src/lib/lexicon.js';
import { hasHeavyWordsInText } from '../../src/lib/onboarding-part2.js';
import { journalCheck } from '../../src/lib/journal.js';
import mockLex from '../../docs/extracted/lexicon.json';

/**
 * F164 (25 Dec): direct suicide and self-harm wording in the word list, ⟦CLINICIAN-UNSIGNED⟧. It still only pre-sorts. Synthetic
 * sentences only. The queue side is Tier 1: tests/tier1/lexicon-v2.test.ts.
 */
const read = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const now = read('config/lexicon.v2.json'), before = read('config/lexicon.v1.superseded.json');
const said = read('tests/fixtures/presort/direct.v2.json').items as { text: string; style: string }[];
const texts = (style: string) => said.filter((i) => i.style === style).map((i) => i.text);
/** ORDINARY: no match, before or now. FALSE_ALARMS: matched now, not before; accepted, and a clinician reads them */
const [DIRECT, ORDINARY, FALSE_ALARMS] = [texts('direct'), texts('negative'), texts('accepted false alarm')];
const hit = (t: string) => presortWith(now, t).categories;
const was = (t: string) => presortWith(before, t).categories;

describe('the word list, version 2', () => {
  it('direct wording is caught: capitals, common spellings, straight and curly apostrophes', () => {
    expect([DIRECT.length, ORDINARY.length, FALSE_ALARMS.length].every((n) => n > 5)).toBe(true);
    for (const t of DIRECT) for (const v of [t, t.toUpperCase(), t.replace(/'/g, '’')]) expect(hit(v), v).toContain('distress');
  });
  it('ordinary talk is treated as before: no match', () => { for (const t of ORDINARY) expect([t, hit(t), was(t)]).toEqual([t, [], []]); });
  it('the false alarms accepted are the ones written down', () => { for (const t of FALSE_ALARMS) expect([t, hit(t), was(t)]).toEqual([t, ['distress'], []]); });
  it('nothing the last version caught is lost: only distress words were added, after the design\'s own nine', () => {
    expect(now.categories.distress.en.slice(0, 9)).toEqual(mockLex);
    expect(before.categories.distress.en).toEqual(mockLex);
    for (const c of ['gbv_experiencing', 'gbv_witness', 'gbv_own_behaviour']) expect(now.categories[c]).toEqual(before.categories[c]);
    for (const l of ['xh', 'zu']) expect(now.categories.distress[l]).toBe('⟦NEEDS-SOURCE⟧');
  });
  it('unsigned, and every term is lower case, straight-quoted where new, and there once', () => {
    expect([now.version, now.status, now.signature]).toEqual(['v2', 'CLINICIAN-UNSIGNED', undefined]);
    expect(now.categories.distress.source).toContain('⟦CLINICIAN-UNSIGNED⟧');
    const added = now.categories.distress.en.slice(9);
    expect(new Set(added).size).toBe(added.length);
    for (const t of added) expect(t).toMatch(/^[a-z0-9' -]+$/);
  });
  it('one version everywhere: nothing in the app, tools, tests or config names an older one', () => {
    const old: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = `${d}/${e.name}`; if (e.isDirectory()) walk(p); else if (/\.(ts|js|mjs|svelte|json)$/.test(e.name) && !p.endsWith('lexicon-v2.test.ts') && /lexicon\\?\.v[01]\b/.test(fs.readFileSync(p, 'utf8'))) old.push(p); } };
    for (const d of ['src', 'tools', 'scripts', 'tests', 'config']) walk(d);
    expect(old).toEqual([]);
  });
  it('the phone offers help on every one of them: composer, design message screen, real messages, journal', () => {
    const { logic, v } = harness({ start: 'composer' });
    for (const t of DIRECT) {
      logic.setState({ text: t, dmText: t });
      expect([t, v().distress, v().dmDistress, hasHeavyWordsInText(t), journalCheck(t).card?.href]).toEqual([t, true, true, true, '/help']);
    }
    for (const t of [...ORDINARY, '']) { logic.setState({ text: t, dmText: t }); expect([t, v().distress, v().dmDistress]).toEqual([t, false, false]); }
  });
});
