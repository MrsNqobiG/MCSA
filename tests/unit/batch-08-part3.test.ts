// Batch 08, part 3 (reviewed 19 Dec 2026): behaviour tests for messages-notices.js + static guards on this group's
// MS-18, MS-19 and MS-24 pages. The appeal, booking-thread and MS-25/26/27 helpers were removed (screens dropped or
// rewritten elsewhere).
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { buildWhySeeingExplanation } from '../../src/lib/messages-notices.js';

const PART3_ROUTES = [
  'src/routes/messages/notices/+page.svelte',
  'src/routes/messages/notices/decision/+page.svelte',
  'src/routes/messages/why/+page.svelte'
] as const;

describe('Batch 08 part 3: staff notices and why-seeing rules', () => {
  it('explains MS-24 strictly from his own actions, and says plainly when the source is unknown', () => {
    const why = buildWhySeeingExplanation('booking');
    expect(why).toMatchObject({ source: 'booking', guessesState: false });
    expect(why.explanation).toMatch(/because you/i);
    const unknown = buildWhySeeingExplanation('net_alert');
    expect(unknown.source).toBe('unknown');
    expect(unknown.explanation).not.toMatch(/because you/i);
    expect(buildWhySeeingExplanation(undefined).source).toBe('unknown');
  });

  it('keeps HelpLink outside LookPage, enforces kit boundaries, tokens, scaled fonts, and zero typed numbers', () => {
    for (const file of PART3_ROUTES) {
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
      expect(src, file).toMatch(/DEMO DATA/); // no notice store exists yet: every one of these screens is demo-labelled

      const style = src.slice(src.indexOf('<style>'), src.indexOf('</style>'));
      for (const m of style.matchAll(/font(?:-size)?\s*:\s*([^;}]*)/g)) {
        if (/\d+(\.\d+)?px/.test(m[1])) expect(m[1], `${file}: ${m[0]}`).toMatch(/calc\([^)]*px \* var\(--lk-a\)/);
      }
    }
  });
});
