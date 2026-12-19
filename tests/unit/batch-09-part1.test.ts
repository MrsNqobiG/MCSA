// Batch 09, part 1 (reviewed 19 Dec 2026): behaviour tests for profile-settings.js + static guards on N27, PF-01,
// PF-02 and PF-06. N14 edit, PF-03/PF-05 Man Power and PF-07 pros were dropped with their helpers; the phone-mode,
// battery, area and autoplay helpers went with the Settings screens that used them.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { buildDaysShowedUpSummary, buildPublicProfilePreview, filterReachedMilestones } from '../../src/lib/profile-settings.js';

const PART1_ROUTES = [
  'src/routes/profile/days/+page.svelte',
  'src/routes/profile/preview/+page.svelte',
  'src/routes/profile/avatar/+page.svelte',
  'src/routes/profile/milestones/+page.svelte'
] as const;

describe('Batch 09 part 1: profile domain rules', () => {
  it('N27 counts each day once, ignores malformed dates, and has an empty state', () => {
    expect(buildDaysShowedUpSummary(['2026-12-04', '2026-12-01', '2026-12-01', 'yesterday'])).toEqual({
      totalDays: 2,
      days: ['2026-12-01', '2026-12-04'],
      isEmpty: false
    });
    expect(buildDaysShowedUpSummary([]).isEmpty).toBe(true);
  });

  it('PF-01 shows striving picks only to the audience he chose, and never anything private', () => {
    const base = { handle: 'Sipho_demo', strivingVisibility: 'crews' as const, strivingPicks: ['Fatherhood'] };
    const anyone = buildPublicProfilePreview({ ...base, audience: 'anyone' });
    expect(anyone.visibleItems.map((i) => i.label)).toEqual(['Handle']);
    const crewMate = buildPublicProfilePreview({ ...base, audience: 'crew_mate' });
    expect(crewMate.visibleItems.map((i) => i.label)).toEqual(['Handle', 'Working towards']);
    const hidden = buildPublicProfilePreview({ ...base, audience: 'crew_mate', strivingVisibility: 'nobody', showFiresides: false, openFiresides: ['Fatherhood'] });
    expect(hidden.visibleItems.map((i) => i.label)).toEqual(['Handle']);
    const labels = JSON.stringify(buildPublicProfilePreview({ ...base, audience: 'crew_mate', bio: 'Dad', province: 'Gauteng', languages: ['English'], showFiresides: true, openFiresides: ['Money'] }));
    expect(labels).not.toMatch(/check-?in|journal|booking|plan/i);
  });

  it('PF-06 keeps only reached milestones, never one from using help', () => {
    expect(
      filterReachedMilestones([
        { id: '1', title: 'First crew', date: 'Today', reached: true, fromHelp: false },
        { id: '2', title: 'Unreached', date: '', reached: false, fromHelp: false },
        { id: '3', title: 'Help item', date: 'Today', reached: true, fromHelp: true }
      ]).map((m) => m.id)
    ).toEqual(['1']);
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
      expect(src, file).toMatch(/DEMO DATA/); // synthetic profile data: every one of these screens is demo-labelled
      expect(src, file).not.toMatch(/localStorage|sessionStorage|fetch\(/);

      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});
