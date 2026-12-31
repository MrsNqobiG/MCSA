import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { STOPS } from '../../src/lib/next-man.js';
import { HELP_ROUTES, OTHER_MAN, otherMan, queuedByMismatch } from '../../src/lib/server/queued-by';

/** L94 — the server's half of "a queued write is never sent under another man's name" (pre-mortem B3). */
describe('queuedByMismatch', () => {
  it('a live write (no queuedBy) is never refused', () => {
    expect(queuedByMismatch(undefined, 'Thabo')).toBe(false);
    expect(queuedByMismatch(null, 'Thabo')).toBe(false);
  });
  it('his own queued write passes, whatever the case', () => {
    expect(queuedByMismatch('thabo', 'Thabo')).toBe(false);
    expect(queuedByMismatch(' THABO ', 'thabo')).toBe(false);
  });
  it('someone else\'s queued write, or one with no session to compare, is refused', () => {
    expect(queuedByMismatch('thabo', 'Sipho')).toBe(true);
    expect(queuedByMismatch('thabo', undefined)).toBe(true);
    expect(queuedByMismatch(42, 'thabo')).toBe(true);
  });
});

/** F329 — a press on the first man's page is never saved as the next man's */
describe('otherMan', () => {
  it('refuses a write from another man\'s page', () => { expect(otherMan('/api/saved', 'thabo', 'Sipho')).toBe(true); expect(otherMan('/api/rooms/prefs', '%E0%A4%A', 'Sipho')).toBe(true); });
  it('lets his own through, whatever the case and letters', () => { expect(otherMan('/api/saved', 'THABO', 'Thabo')).toBe(false); expect(otherMan('/api/saved', encodeURIComponent('Zoë'), 'zoë')).toBe(false); });
  it('says nothing where the page did not say, or nobody is signed in (401 is the answer then)', () => { expect(otherMan('/api/saved', null, 'Sipho')).toBe(false); expect(otherMan('/api/saved', 'thabo', undefined)).toBe(false); });
  it('never stands between a man and a person, or a sign-in, sign-up, recovery or log-out', () => { for (const p of [...HELP_ROUTES, '/api/auth/signout', '/api/auth/signup', '/api/auth/recover']) expect(otherMan(p, 'thabo', 'Sipho'), p).toBe(false); });
  it('a consent from the man\'s own page is not refused, whatever the capitals', () => { expect(otherMan('/api/consent', 'THABO', 'thabo')).toBe(false); });
  it('the refusal names nobody', () => { expect(OTHER_MAN).toEqual({ ok: false, reason: 'other_man', helpUrl: '/help' }); });

  const files = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(path.join(dir, e.name)) : [path.join(dir, e.name)]));
  it('every address that raises or changes a request for a person is on the list', () => {
    const found = files('src/routes/api').filter((f) => f.endsWith('+server.ts')).filter((f) => { const s = fs.readFileSync(f, 'utf8');
      return /\b(raiseTicket|takeNameOff|raiseWorry)\b/.test(s) || (/export const (POST|PUT|PATCH|DELETE)\b/.test(s) && /crisis|\bhelp\b|worr|not-?safe|urgent/.test(path.dirname(f).slice('src/routes/api'.length))); })
      .map((f) => '/' + path.dirname(f).slice('src/routes/'.length));
    expect(found).toContain('/api/crisis/tickets'); for (const f of found) expect(HELP_ROUTES as readonly string[], f).toContain(f);
  });
  it('the page stops one press only, the one the server cannot refuse: every other press goes through, help above all', () => { expect(STOPS).toEqual(['[data-action="logOutNow"]']); });
  it('only the check itself reads whose page it is: no log, no route', () => {
    expect(files('src').filter((f) => /\.(ts|js|svelte)$/.test(f) && fs.readFileSync(f, 'utf8').includes('x-page-man')).sort()).toEqual(['src/hooks.server.ts', 'src/lib/MockupApp.svelte', 'src/lib/phone-errands.ts']);
    expect(fs.readFileSync('src/hooks.server.ts', 'utf8').split('x-page-man').length - 1, 'read once').toBe(1);
  });
});
