// Batch 07, part 2: static guards (the rules themselves: tests/tier1/crews.test.ts, crew-huddles.test.ts) across
// N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, and MJ-21.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const PART2_ROUTES = [
  'src/routes/crews/start/+page.svelte',
  'src/routes/crews/[id]/+page.svelte',
  'src/routes/crews/[id]/goal/+page.svelte',
  'src/routes/crews/[id]/huddle/+page.svelte',
  'src/routes/crews/[id]/awards/+page.svelte',
  'src/routes/crews/[id]/awards/suggest/+page.svelte',
  'src/routes/crews/[id]/merge/+page.svelte',
  'src/routes/crews/[id]/leave/+page.svelte'
] as const;

describe('Batch 07 part 2: crew start, board, goal, huddle, awards, merge, and leave rules', () => {
  it('keeps HelpLink outside LookPage, enforces kit boundaries, tokens, scaled fonts, and zero typed numbers', () => {
    for (const file of PART2_ROUTES) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src.indexOf('<HelpLink'), file).toBeGreaterThan(-1);
      expect(src.indexOf('<HelpLink'), file).toBeLessThan(src.indexOf('<LookPage>'));
      expect(src, file).not.toMatch(/from\s+['"](bits-ui|sveltekit-superforms|lucide-static)['"]/);
      expect(src, file).not.toContain('{@html');
      expect(src, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src, file).not.toMatch(/backdrop-filter|blur\(/);
      expect(src, file).not.toMatch(/tel:\+?\d{5,}|wa\.me\/\d{8,}|\b0\d{2,3}[ -]\d{3}[ -]\d{3,4}\b/);
      expect(src, file).not.toMatch(/console\.(log|info|warn|error|debug)\(/);
      expect(src, file).not.toMatch(/:\s*any\b|\bas any\b/);

      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});

// Reviewed 19 Dec: guards for the N12 events routes (their Gemini guards lived in the dropped batch-14 tests).
describe('N12 events routes: honest demo, no check-in promises, nothing kept on the phone', () => {
  const EVENT_FILES = [
    'src/routes/events/+page.svelte',
    'src/routes/events/[id]/+page.svelte',
    'src/routes/events/[id]/rsvp/+page.svelte'
  ] as const;
  // F446: crew link-ups are real now (tests/tier1/crew-linkups.test.ts), so they keep every rule here but the demo label
  const REAL = ['src/routes/events/linkups/+page.svelte', 'src/routes/events/linkups/new/+page.svelte'];

  it('labels every events screen N12, never links the missing check-in, and never promises Man Power', () => {
    for (const file of [...EVENT_FILES, ...REAL]) {
      const src = fs.readFileSync(file, 'utf8');
      const markup = src.replace(/<!--[\s\S]*?-->/g, '');
      expect(markup, file).toContain('data-screen-code="N12"');
      expect(markup, file).not.toContain('/events/checkin');
      expect(markup, file).not.toMatch(/validateEventCheckinCode|\+\s*\d+\s*Man Power/);
      expect(markup, file).not.toMatch(/localStorage\.setItem|sessionStorage/);
      expect(markup, file).not.toMatch(/buildNeutralCalendarIcs/);
      expect(src.indexOf('<HelpLink/>'), file).toBeLessThan(src.indexOf('<LookPage>'));
      expect(markup.includes('DEMO DATA'), file).toBe(!REAL.includes(file));
    }
  });
});
