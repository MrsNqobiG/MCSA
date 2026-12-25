// Batch 06, part 1: behaviour tests for majita-part2.js + static guards across MJ-30, MJ-31, MJ-32, N11, MJ-06, MJ-09.
// Reviewed 19 Dec: MJ-07 (heavy-words card) is Crisis-topic and not in this branch; its plain-file checks were removed.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  MAJITA_P2,
  rankFiresideLeaderboard,
  resolveChallengeResultCard,
  resolveHeldPostReason,
  resolveRitualState,
  resolveTimeoutNotice
} from '../../src/lib/majita-part2.js';

const THEMED_ROUTES = [
  'src/routes/challenges/result/+page.svelte',
  'src/routes/challenges/leaderboard/+page.svelte',
  'src/routes/challenges/walkthrough/+page.svelte',
  'src/routes/firesides/ritual/+page.svelte',
  'src/routes/firesides/timeout/+page.svelte',
  'src/routes/posts/held/+page.svelte'
] as const;

describe('Batch 06 part 1: leaderboard, result card, ritual, timeout, and held-post rules', () => {
  it('ranks qualifying Firesides by record, excludes sensitive Firesides, and strips Man Power totals (MJ-31)', () => {
    const ranked = rankFiresideLeaderboard(MAJITA_P2.mj31.demoRows);
    expect(ranked.map((r) => r.id)).toEqual(['growth', 'father', 'money']);
    expect(JSON.stringify(ranked)).not.toMatch(/bmj|manPower|9999|8888|7777/i);
  });

  it('builds win/loss/draw MJ-30 cards with zero numeric scores, zero points lost, and C34 encouragement on loss', () => {
    const loss = resolveChallengeResultCard({ outcome: 'loss', winnerName: 'Fatherhood', teamName: 'Money & Hustle' });
    expect(loss.showsNumbers).toBe(false);
    expect(loss.pointsLost).toBe(0);
    expect(loss.encouragement).toBeTruthy();

    const draw = resolveChallengeResultCard({ outcome: 'draw', role: 'supporter' });
    expect(draw.outcome).toBe('draw');
    expect(draw.encouragement).toBeNull();
  });

  it('guards N11 ritual without moderator, resolves MJ-09 Δ181 notice with no promised time, and keeps MJ-06 one-room & help-safe', () => {
    expect(resolveRitualState({ requestedState: 'live', moderatorPresent: false })).toBe('no_moderator');
    expect(resolveRitualState({ requestedState: 'live', moderatorPresent: true })).toBe('live');

    const held = resolveHeldPostReason('anger_home');
    expect(held.isAngerHome).toBe(true);
    expect(held.promisesTime).toBe(false);
    expect(held.message).toContain('Your post is waiting for a quick check by a person before others see it.');

    const to = resolveTimeoutNotice({ roomName: 'Fatherhood' });
    expect(to.oneRoomOnly).toBe(true);
    expect(to.helpBlocked).toBe(false);
    expect(to.untilLabel).toBe('Length not set yet'); // no length is invented
  });

  it('enforces kit/token/scaled-font rules on themed routes', () => {
    for (const file of THEMED_ROUTES) {
      const src = fs.readFileSync(file, 'utf8');
      expect(src.indexOf('<HelpLink/>'), file).toBeGreaterThan(-1);
      expect(src.indexOf('<HelpLink/>'), file).toBeLessThan(src.indexOf('<LookPage>'));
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
