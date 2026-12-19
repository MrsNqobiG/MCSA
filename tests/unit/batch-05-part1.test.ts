// Batch 05, part 1: behaviour tests for src/lib/majita.js + static guards across N100, MJ-23 and A13.
// Reviewed 19 Dec: the check-in screens (MJ-01/02/03/22/24) are Crisis-topic and not in this branch, so their
// helpers, file lists and assertions were removed; TodayCard belongs to another review group.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  aggregateDailyMoodMap,
  buildYourWeekSummary,
  filterPublicSearchResults
} from '../../src/lib/majita.js';

const THEMED_FILES = [
  'src/routes/majita/new-brothers/+page.svelte',
  'src/routes/majita/week/+page.svelte',
  'src/routes/majita/map/+page.svelte'
] as const;

describe('Batch 05 part 1: Majita search, check-in, weekly, and map domain rules', () => {
  it('excludes crews, DMs, sensitive Firesides, and blocked authors from A16 Search (Δ071)', () => {
    const out = filterPublicSearchResults(
      [
        { id: '1', title: 'Fatherhood Fireside', subline: 'Open room', kind: 'fireside' },
        { id: '2', title: 'Better Man Journey', subline: 'Sensitive room', kind: 'sensitive_fireside' },
        { id: '3', title: 'My crew chat', subline: 'Crew', kind: 'crew' },
        { id: '4', title: 'Private DM', subline: 'Direct message', kind: 'dm' },
        { id: '5', title: 'Public post by blocker', subline: 'Fatherhood', kind: 'post', authorId: 'u-blocker' },
        { id: '6', title: 'Public post by brother', subline: 'Fatherhood', kind: 'post', authorId: 'u-ok' }
      ],
      { query: 'fatherhood', viewerId: 'me', blocks: [{ blockerId: 'u-blocker', blockedId: 'me' }] }
    );
    expect(out.scopeNote).toBe('Search skips crews, messages and sensitive Firesides.');
    expect(out.results.map((r) => r.id)).toEqual(['1', '6']);
  });

  it('builds a private, unranked MJ-23 week summary', () => {
    expect(buildYourWeekSummary({ daysShowedUp: 0, brothersBacked: 0, stepsDone: 0 })).toMatchObject({
      isQuiet: true,
      ranked: false,
      showsDecline: false
    });
    expect(buildYourWeekSummary({ daysShowedUp: 4, brothersBacked: 2, stepsDone: 3 })).toMatchObject({
      daysShowedUp: 4,
      brothersBacked: 2,
      stepsDone: 3,
      isQuiet: false
    });

  });

  it('enforces A13 province rounding & opt-out suppression', () => {
    const map = aggregateDailyMoodMap([
      ...Array.from({ length: 12 }, () => ({ province: 'Gauteng', mood: 'steady' as const })),
      ...Array.from({ length: 8 }, () => ({ province: 'Western Cape', mood: 'low' as const })),
      ...Array.from({ length: 15 }, () => ({ province: 'Western Cape', mood: 'low' as const, optedOut: true }))
    ]);
    expect(map.allowPins).toBe(false);
    expect(map.nationalRounded).toBe(20);
    expect(map.provinces.find((p) => p.province === 'Gauteng')?.roundedCount).toBe(10);
    expect(map.provinces.find((p) => p.province === 'Western Cape')?.suppressed).toBe(true);
  });

  it('enforces kit/token/scaled-font rules on themed files', () => {
    for (const file of THEMED_FILES) {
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
