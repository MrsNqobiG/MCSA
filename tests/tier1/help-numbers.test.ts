// GC1 (Gemini batch 01, rewritten): the grouped help numbers on /help/numbers and /help/someone-else.
// Tier 1 (CLAUDE.md §7, crisis spine): written before src/lib/help-lines.js was brought in; it failed first.
// What it holds: no line is ever lost or invented by the grouping, every number comes from the generated card
// module (docs/extracted/crisis-lines.json + overrides), and no help page or its copy calls a number "verified"
// before the §12.4 human re-dial.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { crisisLines } from '../../src/lib/generated/crisis-lines';
import {
  groupCrisisLines,
  checkNoteForLine,
  isEmergencyLine,
  isTextLine,
  isGbvLine,
  HELP_SAFETY,
  type CrisisLineItem
} from '../../src/lib/help-lines.js';

const LINES = crisisLines as readonly CrisisLineItem[];
const FILES = [
  'config/help-safety.v0.json',
  'config/help-pages.v0.json',
  'src/lib/help-lines.js',
  'src/lib/components/PlainNumbersBlock.svelte',
  'src/routes/help/numbers/+page.svelte',
  'src/routes/help/someone-else/+page.svelte',
  'src/routes/+error.svelte'
];

describe('GC1 help numbers grouping', () => {
  it('puts every card line in exactly one of Talk / Text / Someone is in danger — none lost, none added', () => {
    const g = groupCrisisLines(LINES);
    const shown = [...g.talk, ...g.text, ...g.danger].map((l) => l.href);
    expect(shown.length).toBe(LINES.length);
    expect(new Set(shown)).toEqual(new Set(LINES.map((l) => l.href)));
    for (const l of g.danger) expect(isEmergencyLine(l)).toBe(true);
    for (const l of g.text) expect(isTextLine(l)).toBe(true);
    expect(g.danger.length).toBeGreaterThan(0);
  });

  it('the GBV group holds only lines from the card (the GBV row stays in Talk as well)', () => {
    const g = groupCrisisLines(LINES);
    for (const l of g.gbv) {
      expect(isGbvLine(l)).toBe(true);
      expect(LINES.some((c) => c.href === l.href && c.number === l.number)).toBe(true);
      expect(g.talk.some((t) => t.href === l.href)).toBe(true);
    }
  });

  it('a malformed line is never silently dropped: grouping throws rather than hide a number', () => {
    const broken = [...LINES, { name: 'X', what: 'x', number: '', href: '' }] as CrisisLineItem[];
    expect(() => groupCrisisLines(broken)).toThrow();
  });

  it('every line carries an honest check note; none says verified or checked', () => {
    for (const l of LINES) {
      const note = checkNoteForLine(l);
      expect([HELP_SAFETY.checkNotes.helplineUnchecked, HELP_SAFETY.checkNotes.emergencyUnchecked]).toContain(note);
      expect(note).not.toMatch(/\bverified\b/i);
    }
  });

  it('help copy and pages type no number and never call the numbers verified', () => {
    for (const f of FILES) {
      const src = fs.readFileSync(f, 'utf8');
      for (const l of LINES) {
        expect(src, `${f} types ${l.href}`).not.toContain(l.number);
        expect(src, `${f} types ${l.href}`).not.toContain(l.href);
      }
      expect(src, `${f} says verified`).not.toMatch(/\bverified\b/i);
      expect(src, `${f} shows an internal code`).not.toMatch(/\((C29|ST-\d+)\)/);
    }
  });

  it('the help copy is marked unsigned and unreviewed', () => {
    for (const f of ['config/help-safety.v0.json', 'config/help-pages.v0.json']) {
      const raw = fs.readFileSync(f, 'utf8');
      expect(raw).toContain('⟦CLINICIAN-UNSIGNED⟧');
      expect(raw).toContain('⟦COPY-UNREVIEWED⟧');
    }
  });
});
