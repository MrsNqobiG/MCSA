// Batch 07, part 1: behaviour tests for crews-community.js + static guards across
// MJ-17, N97, N102, N103, N86, N87, MJ-18, and MJ-19. What wins, questions and shoutouts DO is proved on the real
// server: tests/tier1/walls.test.ts and tests/e2e/walls.spec.ts (F2).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  DEMO_CREWS,
  lookupCrewByCode,
  matchOpenCrew,
  validateCharterJoin
} from '../../src/lib/crews-community.js';

const PART1_ROUTES = [
  'src/routes/wins/new/+page.svelte',
  'src/routes/pass-it-down/+page.svelte',
  'src/routes/shoutouts/new/+page.svelte',
  'src/routes/shoutouts/+page.svelte',
  'src/routes/crews/+page.svelte',
  'src/routes/crews/join/+page.svelte',
  'src/routes/crews/browse/+page.svelte',
  'src/routes/crews/charter/+page.svelte'
] as const;

describe('Batch 07 part 1: crew discovery rules, and the page rules for wins, Pass it down and shoutouts', () => {
  it('matches crews by rules only (N87), looks up codes without sharer/count leaks (MJ-18), and gates charter join (MJ-19)', () => {
    const hit = matchOpenCrew(DEMO_CREWS, {
      themeId: 'fatherhood',
      language: 'English',
      time: 'Weekday evenings (19:00)',
      province: 'Gauteng'
    });
    expect(hit.matched?.id).toBe('crew-dads-gp');
    expect(hit.waitlisted).toBe(false);

    const miss = matchOpenCrew(DEMO_CREWS, {
      themeId: 'skills',
      language: 'Setswana',
      time: 'Sunday afternoons (16:00)',
      province: 'Limpopo'
    });
    expect(miss.matched).toBeNull();
    expect(miss.waitlisted).toBe(true);
    expect(miss.waitlistLine).toContain('start a crew');

    expect(lookupCrewByCode(DEMO_CREWS, 'DADS-2026')).toMatchObject({
      ok: true,
      revealsSharer: false,
      showsMemberCount: false
    });
    expect(lookupCrewByCode(DEMO_CREWS, 'WALK-2026')).toMatchObject({
      ok: false,
      reason: 'crew_full'
    });

    expect(validateCharterJoin({ crewId: 'crew-dads-gp', agreed: false })).toEqual({
      ok: false,
      reason: 'charter_required'
    });
    expect(validateCharterJoin({ crewId: 'crew-dads-gp', agreed: true, sharedWelcomeCard: false })).toMatchObject({
      ok: true,
      showsWelcomeCardInCrew: false
    });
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

      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});
