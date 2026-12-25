// Batch 07, part 2: behaviour tests for crews-live.js + static guards across
// N88, N89, MJ-33, N90, MJ-34, MJ-35, MJ-20, and MJ-21.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  GENTLE_CREW_STICKERS,
  assignMonthlyHuddleAwards,
  filterCrewGoalDoneTicks,
  resolveCrewLeaveAction,
  resolveCrewMergeChoice,
  resolveHuddleOpener,
  validateCrewChatMessage,
  validateStartCrewRequest
} from '../../src/lib/crews-live.js';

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
  it('validates N88 Start a crew with Δ085 default guide model and Δ006 shared-only invites', () => {
    expect(validateStartCrewRequest({ name: 'ab', charter: 'Listen first always.' })).toEqual({
      ok: false,
      reason: 'name_invalid'
    });
    expect(
      validateStartCrewRequest({ name: 'Cape Dads', charter: 'Listen first, keep it inside the crew.' })
    ).toMatchObject({
      ok: true,
      guideChoice: 'rotating_with_grootman_backup',
      requiresApproval: true,
      invitesUnlockOnlySharedActions: true
    });
  });

  it('enforces gentle stickers in sensitive crews, done-only MJ-33 ticks (Δ131), and Δ086/Δ145 huddle openers', () => {
    const sens = validateCrewChatMessage({ body: 'Taking a breath tonight', sensitive: true });
    expect(sens).toMatchObject({
      ok: true,
      ralliesAllowed: false,
      allowedStickers: GENTLE_CREW_STICKERS
    });

    const ticks = filterCrewGoalDoneTicks([
      { handle: 'A_demo', done: true, doneAt: 'Tue' },
      { handle: 'B_demo', done: false }
    ]);
    expect(ticks.doneMembers.map((m) => m.handle)).toEqual(['A_demo']);
    expect(ticks.showsNotYet).toBe(false);
    expect(ticks.hasWinner).toBe(false);
    expect(ticks.awardsManPower).toBe(false);

    expect(
      resolveHuddleOpener({
        guideHandle: 'G',
        backupHandle: 'B',
        nextRotaHandle: 'R',
        guideAbsent: true,
        backupAbsent: false
      })
    ).toMatchObject({ openerHandle: 'B', countsForManPowerAfterMinutes: 15 });

    expect(
      resolveHuddleOpener({
        guideHandle: 'G',
        backupHandle: 'B',
        nextRotaHandle: 'R',
        guideAbsent: true,
        backupAbsent: true
      }).openerHandle
    ).toBe('R');
  });

  it('assigns exactly one award per opted-in man (Δ185), blocks sensitive crews by default, and keeps merge/leave consensual & silent', () => {
    const sensOff = assignMonthlyHuddleAwards({
      optedInHandles: ['A', 'B'],
      sensitiveCrew: true,
      sensitiveAwardsEnabled: false
    });
    expect(sensOff.enabled).toBe(false);

    const awards = assignMonthlyHuddleAwards({ optedInHandles: ['A', 'B', 'C'] });
    expect(awards.enabled).toBe(true);
    expect(awards.assignments).toHaveLength(3);
    expect(awards.aiPicksAward).toBe(false);
    expect(awards.hasWinner).toBe(false);
    expect(awards.showsSuggestionCounts).toBe(false);

    expect(resolveCrewMergeChoice('stay').moved).toBe(false);
    expect(resolveCrewMergeChoice('join').requiresExplicitYes).toBe(true);
    expect(resolveCrewLeaveAction('leave').notifiesCrewWhy).toBe(false);
    expect(resolveCrewLeaveAction('move').notifiesCrewWhy).toBe(false);
  });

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
    'src/routes/events/[id]/rsvp/+page.svelte',
    'src/routes/events/linkups/+page.svelte',
    'src/routes/events/linkups/new/+page.svelte'
  ] as const;

  it('labels every events screen N12, never links the missing check-in, and never promises Man Power', () => {
    for (const file of EVENT_FILES) {
      const src = fs.readFileSync(file, 'utf8');
      const markup = src.replace(/<!--[\s\S]*?-->/g, '');
      expect(markup, file).toContain('data-screen-code="N12"');
      expect(markup, file).not.toContain('/events/checkin');
      expect(markup, file).not.toMatch(/validateEventCheckinCode|\+\s*\d+\s*Man Power/);
      expect(markup, file).not.toMatch(/localStorage\.setItem|sessionStorage/);
      expect(markup, file).not.toMatch(/buildNeutralCalendarIcs/);
      expect(src.indexOf('<HelpLink/>'), file).toBeLessThan(src.indexOf('<LookPage>'));
      expect(markup, file).toContain('DEMO DATA');
    }
  });
});
