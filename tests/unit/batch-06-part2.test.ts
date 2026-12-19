// Batch 06, part 2: behaviour tests for posts-rally-wins.js + static guards across
// N8, MJ-10, MJ-11, MJ-12, MJ-13, N9, MJ-15, MJ-16, and N96 (MJ-14 /worried: plain-page guard only).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import {
  DEMO_WINS,
  filterWinsWall,
  postById,
  resolveRallyConsent,
  validatePostEdit,
  validateRallyRequest,
  validateReportSubmission
} from '../../src/lib/posts-rally-wins.js';

const THEMED_FILES = [
  'src/lib/components/PostActionsSheet.svelte',
  'src/lib/components/ReportSheet.svelte',
  'src/routes/posts/[id]/+page.svelte',
  'src/routes/posts/[id]/edit/+page.svelte',
  'src/routes/posts/[id]/delete/+page.svelte',
  'src/routes/posts/report/+page.svelte',
  'src/routes/rally/request/+page.svelte',
  'src/routes/rally/confirm/+page.svelte',
  'src/routes/wins/+page.svelte'
] as const;

describe('Batch 06 part 2: two-queue reporting, worry routing, Rally consent, and Wins wall rules', () => {
  it('validates post edits with heavy-words pre-sort and looks up demo posts cleanly', () => {
    expect(postById('demo-1')?.room).toBe('Fatherhood');
    expect(postById('no-such-post')).toBeNull();
    expect(validatePostEdit({ body: '   ' })).toEqual({ ok: false, reason: 'empty' });
    expect(validatePostEdit({ body: 'x'.repeat(1501) })).toEqual({ ok: false, reason: 'too_long' });
    expect(validatePostEdit({ body: 'Feeling tired of everything tonight' })).toMatchObject({
      ok: true,
      edited: true,
      heavyWords: true
    });
  });

  it('routes a safety worry away from the N9 enforcement queue', () => {
    // A safety worry submitted to N9 must NEVER enter enforcement
    expect(validateReportSubmission({ category: 'worried_safety', note: 'He seems down' })).toEqual({
      ok: false,
      reason: 'route_to_care_not_enforcement',
      redirectTo: '/worried'
    });

    expect(validateReportSubmission({ category: 'harassment', note: 'Insulting a brother' })).toEqual({
      ok: true,
      queue: 'enforcement',
      category: 'harassment',
      note: 'Insulting a brother',
      reporterHiddenFromAuthor: true
    });
    // Reviewed 19 Dec: MJ-14's care-queue helper was removed (no endpoint; /worried is a plain not-connected page).
  });

  it('requires author consent before any Rally opens (MJ-15/16) and excludes crisis tickets', () => {
    expect(validateRallyRequest({ isCrisisTicket: true })).toEqual({
      ok: false,
      reason: 'not_allowed_on_crisis_ticket'
    });
    expect(validateRallyRequest({ note: 'Backing you today' })).toMatchObject({
      ok: true,
      status: 'awaiting_author_yes',
      autoOpened: false
    });
    expect(resolveRallyConsent('yes')).toEqual({
      active: true,
      silent: false,
      canCloseAnyTime: true,
      showsPublicCount: false
    });
    expect(resolveRallyConsent('no')).toEqual({
      active: false,
      silent: true,
      canCloseAnyTime: true,
      showsPublicCount: false
    });
  });

  it('filters N96 Wins wall safely, excludes unshared wins, and awards zero Man Power', () => {
    const withPrivate = [
      ...DEMO_WINS,
      { id: 'w-priv', handle: 'Hidden_demo', topic: 'Fatherhood', at: 'Today', text: 'Private', sharedByAuthor: false }
    ];
    const all = filterWinsWall(withPrivate);
    expect(all.items.some((w) => w.id === 'w-priv')).toBe(false);
    expect(all.ranked).toBe(false);
    expect(all.awardsManPower).toBe(false);

    const dads = filterWinsWall(withPrivate, { topic: 'Fatherhood' });
    expect(dads.hasFilter).toBe(true);
    expect(dads.items.map((w) => w.id)).toEqual(['w-1']);

    // Unknown or overlong topic resets to All
    const hostile = filterWinsWall(withPrivate, { topic: 'x'.repeat(70) });
    expect(hostile.topic).toBe('All');
    expect(hostile.hasFilter).toBe(false);
  });

  it('enforces plain crisis rules on MJ-14 and kit/token/scaled-font/HelpLink rules on themed files', () => {
    const mj14 = fs.readFileSync('src/routes/worried/+page.svelte', 'utf8');
    expect(mj14).toContain('data-plain=""');
    expect(mj14).not.toMatch(/look\/kit|bits-ui|superforms|LookPage/);
    expect(mj14.indexOf('<HelpLink')).toBeGreaterThan(-1);
    expect(mj14.indexOf('<HelpLink')).toBeLessThan(mj14.indexOf('<main'));
    expect(mj14).not.toContain('{@html');
    expect(mj14).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(mj14).not.toMatch(/tel:\+?\d{5,}|wa\.me\/\d{8,}|\b0\d{2,3}[ -]\d{3}[ -]\d{3,4}\b/);

    for (const file of THEMED_FILES) {
      const src = fs.readFileSync(file, 'utf8');
      if (file.endsWith('+page.svelte')) {
        expect(src.indexOf('<HelpLink'), file).toBeGreaterThan(-1);
        expect(src.indexOf('<HelpLink'), file).toBeLessThan(src.indexOf('<LookPage>'));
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
