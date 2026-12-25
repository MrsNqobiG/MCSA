// Batch 05, part 2: behaviour tests for firesides-challenges.js & N7 zod schema + static guards across
// N7, MJ-04, MJ-25, MJ-26, MJ-27, MJ-28, and MJ-29.
// Reviewed 19 Dec: MJ-05 (client-side GBV/distress classifier) was dropped from this branch, so its test went too.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  computeChallengeOutcome,
  drawChallengeTheme,
  eligibleChallengeRivals,
  FIRESIDES_CHALLENGES_CONFIG,
  resolveDualFiresideChoice,
  validateFiresideRequest
} from '../../src/lib/firesides-challenges.js';
import { schema as n7Schema } from '../../src/routes/firesides/request/schema';

const PART2_FILES = [
  'src/routes/firesides/request/+page.svelte',
  'src/routes/firesides/rules/+page.svelte',
  'src/lib/components/ScoringSheet.svelte',
  'src/routes/challenges/scoring/+page.svelte',
  'src/routes/challenges/new/+page.svelte',
  'src/routes/challenges/invite/+page.svelte',
  'src/routes/challenges/join/+page.svelte',
  'src/routes/challenges/[id]/+page.svelte'
] as const;

describe('Batch 05 part 2: Fireside requests and challenge rules', () => {
  it('enforces Δ138 life-and-interest Fireside names (rejects diagnosis words) both directly and via zod', () => {
    expect(
      validateFiresideRequest({
        name: 'New Dads',
        purpose: 'Men figuring out the first year of fatherhood together.',
        language: 'English'
      })
    ).toEqual({
      ok: true,
      name: 'New Dads',
      purpose: 'Men figuring out the first year of fatherhood together.',
      language: 'English'
    });

    expect(
      validateFiresideRequest({
        name: 'Depression Support',
        purpose: 'A place to talk about low mood every day.',
        language: 'English'
      })
    ).toEqual({ ok: false, reason: 'diagnosis_name' });

    expect(
      n7Schema.safeParse({
        name: 'Anxiety Room',
        purpose: 'Talking through panic and worry together.',
        language: 'English'
      }).success
    ).toBe(false);

    expect(
      n7Schema.safeParse({
        name: 'After the Loss',
        purpose: 'Brothers walking through grief and remembering loved ones.',
        language: 'isiZulu'
      }).success
    ).toBe(true);
  });

  it('excludes sensitive Firesides from rivals, enforces dual-membership rules, and hides all numeric scores (Δ125/Δ175)', () => {
    const rivals = eligibleChallengeRivals(FIRESIDES_CHALLENGES_CONFIG.challenges.demoFiresides, 'father');
    expect(rivals.map((r) => r.id)).toEqual(['money', 'growth']);
    expect(JSON.stringify(rivals)).not.toMatch(/bmj|lgbtq|manPower|points/i);

    expect(drawChallengeTheme(0).id).toBe('soccer');
    expect(drawChallengeTheme(2).id).toBe('braai');

    expect(
      resolveDualFiresideChoice({ inBoth: true, sideAId: 'a', sideBId: 'b', playSide: 'a', cheerSide: 'a' })
    ).toEqual({ ok: false, reason: 'same_side_play_and_cheer' });

    expect(
      resolveDualFiresideChoice({ inBoth: false, sideAId: 'a', sideBId: 'b', playSide: 'a', cheerSide: 'b' })
    ).toEqual({ ok: false, reason: 'dual_membership_required' });

    expect(
      resolveDualFiresideChoice({ inBoth: true, sideAId: 'a', sideBId: 'b', playSide: 'a', cheerSide: 'b' })
    ).toEqual({ ok: true, playSide: 'a', cheerSide: 'b', playWeight: 1, cheerWeight: 0.5 });

    // 100 + 0.5*20 = 110 vs 100 + 0.5*20 = 110 -> draw, with zero numeric scores exposed
    expect(
      computeChallengeOutcome({ playersA: [100], supportersA: [20], playersB: [100], supportersB: [20] })
    ).toEqual({ outcome: 'draw', exposesNumbers: false, pointsLost: 0 });

    expect(
      computeChallengeOutcome({ playersA: [100], supportersA: [40], playersB: [110], supportersB: [0] }).outcome
    ).toBe('win_a');
  });

  it('keeps HelpLink outside LookPage, enforces kit boundaries, tokens, scaled fonts, and zero typed numbers', () => {
    for (const file of PART2_FILES) {
      const src = fs.readFileSync(file, 'utf8');
      if (file.endsWith('+page.svelte')) {
        expect(src.indexOf('<HelpLink/>'), file).toBeGreaterThan(-1);
        expect(src.indexOf('<HelpLink/>'), file).toBeLessThan(src.indexOf('<LookPage>'));
      }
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
