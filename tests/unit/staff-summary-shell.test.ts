// L706: the in-phone staff shells (E4/D2) show real counts from /api/staff/summary (B's L434). This guards the honest-state
// rules the quality gate cares about: a count is shown ONLY when it is a real number (null → nothing, never 0), there is a
// loading and an error state with a Refresh, and mfaEnrolled:false routes to /mfa/enrol — never a man's words or a decision
// on the phone. Source-level (the components are v-only; the fetch lives in the host). Comment-stripped so it is not tautological.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';

const strip = (s: string) => s.replace(/<!--[\s\S]*?-->/g, '').replace(/\/\/[^\n]*/g, '');
const e4 = strip(fs.readFileSync('src/lib/screens/ExpertDashScreen.svelte', 'utf8'));
const d2 = strip(fs.readFileSync('src/lib/screens/ModQueueScreen.svelte', 'utf8'));

describe.each([
  ['E4 ExpertDashScreen', e4, ['expert.tier1Open', 'expert.mineClaimed', 'expert.bookingsToday']],
  ['D2 ModQueueScreen', d2, ['moderate?.reports', 'moderate?.rallies', 'moderate?.words']],
])('%s staff-summary shell', (_name, src, counts) => {
  it('guards every count with the finite-number check (null is never shown as 0)', () => {
    for (const c of counts) expect(src).toContain(`num(v.staff.${c})`);
  });
  it('defines num() as a finite guard that returns null, never 0', () => {
    expect(src).toMatch(/Number\.isFinite\(n\)\s*\?\s*n\s*:\s*null/);
  });
  it('has a loading state and an error state, each with a Refresh control', () => {
    expect(src).toContain("v.staff.state === 'loading'");
    expect(src).toContain("v.staff.state === 'error'");
    expect(src).toContain('data-action="staffRefresh"');
    expect(src).toContain('onclick={v.staffRefresh}');
  });
  it('routes a staff member without a second factor to /mfa/enrol, not into the counts', () => {
    expect(src).toContain('v.staff.mfaEnrolled === false');
    expect(src).toContain('href="/mfa/enrol"');
  });
  it('shows the "as of HH:MM" freshness stamp (no polling)', () => {
    expect(src).toContain('hhmm(v.staff.at)');
  });
});
