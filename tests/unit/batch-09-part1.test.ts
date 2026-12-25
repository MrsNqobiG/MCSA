// Batch 09, part 1 (reviewed 19 Dec 2026): behaviour tests for profile-settings.js + static guards on N27, PF-01,
// PF-02 and PF-06. N14 edit, PF-03/PF-05 Man Power and PF-07 pros were dropped with their helpers; the phone-mode,
// battery, area and autoplay helpers went with the Settings screens that used them.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { daysByMonth } from '../../src/lib/profile-settings.js';

const PART1_ROUTES = [
  'src/routes/profile/days/+page.svelte',
  'src/routes/profile/preview/+page.svelte',
  'src/routes/profile/avatar/+page.svelte',
  'src/routes/profile/milestones/+page.svelte'
] as const;

describe('Batch 09 part 1: profile domain rules', () => {
  it('N27 puts the days under their months, newest month first', () => {
    expect(daysByMonth([])).toEqual([]);
    const m = daysByMonth(['2025-12-31', '2026-12-01', '2026-12-04']);
    expect(m.map((x) => [x.id, x.days])).toEqual([['2026-12', ['2026-12-01', '2026-12-04']], ['2025-12', ['2025-12-31']]]);
    expect(m[0].name).toBe('December 2026');
  });

  it('keeps HelpLink outside LookPage, enforces kit boundaries, tokens, scaled fonts, and zero typed numbers', () => {
    for (const file of PART1_ROUTES) {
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
      expect(src, file).not.toMatch(/DEMO DATA|localStorage|sessionStorage/); // real since F3: tests/tier1/progress.test.ts

      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});
