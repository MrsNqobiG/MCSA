// Better Man (N114 and the reviewed Gemini batch 12–14 pages): the five parts, and static guards over every page in the
// Screens builder's Better Man group (review 19 Dec 2026). The guards read source: they are not behaviour evidence.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { BETTER_MAN_PARTS, BETTER_MAN_TITLE } from '../../src/lib/better-man.js';

const PAGES: Record<string, string> = {
  'src/routes/better-man/+page.svelte': 'N114',
  'src/routes/better-man/welcome/+page.svelte': 'BM-01',
  'src/routes/better-man/courses/+page.svelte': 'L1',
  'src/routes/better-man/courses/[id]/+page.svelte': 'BM-02',
  'src/routes/better-man/courses/[id]/lesson/[lessonId]/+page.svelte': 'L2',
  'src/routes/better-man/courses/[id]/complete/+page.svelte': 'BM-03',
  'src/routes/better-man/courses/[id]/finished/+page.svelte': 'BM-04',
  'src/routes/better-man/courses/extra/+page.svelte': 'BM-05',
  'src/routes/better-man/plans/from-lesson/+page.svelte': 'N115',
  'src/routes/better-man/plans/done/+page.svelte': 'BM-10',
  'src/routes/better-man/tasks/confirm/+page.svelte': 'BM-32',
  'src/routes/better-man/tools/+page.svelte': 'BM-35',
  'src/routes/better-man/tools/[id]/+page.svelte': 'BM-36',
  'src/routes/better-man/tools/[id]/evidence/+page.svelte': 'BM-37',
  'src/routes/better-man/tools/[id]/after/+page.svelte': 'BM-38',
  'src/routes/better-man/tools/is-this-normal/+page.svelte': 'BM-39',
  'src/routes/better-man/lookback/+page.svelte': 'N93',
  'src/routes/better-man/challenges/+page.svelte': 'N94',
  'src/routes/better-man/challenges/[id]/+page.svelte': 'N95',
  'src/routes/better-man/journal/privacy/+page.svelte': 'BM-13',
  'src/routes/better-man/pros/+page.svelte': 'BM-40',
  'src/routes/better-man/brothers-fund/+page.svelte': 'BM-45',
  'src/routes/better-man/man-power/terms/+page.svelte': 'BM-24'
};
const NOT_IN_BRANCH = /PlainNumbersBlock|GrootmanWorryCard|QuickExitButton|HeavyWordsCard|journal-crypto-store|device-wipe|onboarding-part2|help-lines|help-care|escalation|safety-plan/;

describe('Better Man five parts (N114, Δ180)', () => {
  it('has the five decided parts in order, none earning Man Power directly, each with a page in this app', () => {
    expect(BETTER_MAN_TITLE).toBe('Better Man');
    expect(BETTER_MAN_PARTS.map((p) => p.id)).toEqual(['plans', 'tools', 'journal', 'courses', 'pros']);
    expect(BETTER_MAN_PARTS.map((p) => p.code)).toEqual(['N91', 'BM-35', 'N119', 'L1', 'BM-40']);
    expect(BETTER_MAN_PARTS.every((p) => p.earnsManPowerDirectly === false)).toBe(true);
    expect(BETTER_MAN_PARTS.find((p) => p.id === 'journal')?.href).toBe('/journal'); // the one encrypted journal
    for (const p of BETTER_MAN_PARTS) {
      const dir = p.href === '/journal' ? 'src/routes/journal' : `src/routes${p.href}`;
      expect(fs.existsSync(`${dir}/+page.svelte`), p.href).toBe(true);
    }
  });
});

describe('Better Man pages: static guards (source, not behaviour)', () => {
  for (const [file, code] of Object.entries(PAGES)) {
    it(`${code} ${file}`, () => {
      const src = fs.readFileSync(file, 'utf8');
      expect(src).toContain(`data-screen-code="${code}"`);
      const help = src.indexOf('<HelpLink');
      expect(help, 'HelpLink present').toBeGreaterThan(-1);
      expect(help, 'HelpLink before <main>').toBeLessThan(src.indexOf('<main'));
      expect(help, 'HelpLink outside LookPage').toBeLessThan(src.indexOf('<LookPage>'));
      expect(src).not.toMatch(/@html|innerHTML|console\.|sessionStorage|fetch\(|tel:|wa\.me|gradient|blur\(/);
      expect(src).not.toMatch(/#[0-9a-fA-F]{3,6}\b/);
      expect(src).not.toMatch(/\d{7,}/);
      expect(src).not.toMatch(NOT_IN_BRANCH);
      expect(src).not.toMatch(/toast\(/); // no "Saved"/"Sent" toasts: every state is said on the page
      // plain localStorage only for the reviewed non-health flags: BM-01 seen (read on N114), N95 day count
      const code_ = src.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/[^\n]*/g, '');
      if (/localStorage/.test(code_)) expect(['N114', 'BM-01', 'N95'], `${code} uses localStorage`).toContain(code);
    });
  }
});
