import { describe, expect, it, vi } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import table from '../../config/staff-doors.v0.json';
import { staffLine } from '../../src/lib/server/staff-line';

/** F257 (X-24) — who gets the staff status line, and that it never holds a page. */
type Session = NonNullable<App.Locals['session']>;
const who = (role: string, o: Partial<Session> = {}) => ({ accountId: 'a', sessionId: 's', handle: 'synthetic', role, expertStatus: role === 'expert' ? 'verified' : 'none', mfaEnrolled: true, ...o }) as unknown as Session;
const at = (session: Session | null, p = '/admin') => ({ locals: { session } as App.Locals, url: new URL('http://localhost' + p) }), fine = { well: true, text: 'Everything is working.' };

describe('the staff status line', () => {
  it('staff who are let in get it; nobody else, and nothing is even looked up for them', async () => {
    const look = vi.fn(async () => fine);
    for (const s of [null, who('member'), who('expert', { expertStatus: 'pending' } as Partial<Session>), who('admin', { mfaEnrolled: false } as Partial<Session>)]) expect(await staffLine(at(s), look)).toEqual({ staffStatus: null });
    expect(await staffLine(at(who('admin'), '/staff/status'), look)).toEqual({ staffStatus: null }); expect(look).not.toHaveBeenCalled();
    for (const r of ['expert', 'moderator', 'admin']) expect(await staffLine(at(who(r)), look)).toEqual({ staffStatus: fine });
  });
  it('a look that never ends does not hold the page, and is never shown as fine', async () => {
    const t = Date.now(), r = await staffLine(at(who('moderator')), () => new Promise(() => {}));
    expect(r.staffStatus).toMatchObject({ well: false }); expect(Date.now() - t).toBeLessThan(1500);
  });
  it('every staff page is under a layout that has it, and starts with the help link that shows it', () => {
    const NOT = ['review', 'mfa', 'mfa/enrol']; // the Crisis builder's queue, and signing in
    const words = (d: string) => fs.readdirSync(path.join('src/routes', d)).filter((f) => f.endsWith('.svelte')).map((f) => fs.readFileSync(path.join('src/routes', d, f), 'utf8')).join('');
    const doors = [...table.kinds.flatMap((k) => k.doors), ...table.nothingPrivate, ...table.ownAccount].filter((d) => fs.existsSync(path.join('src/routes', d, '+page.svelte')) && !NOT.includes(d));
    expect(doors.length).toBeGreaterThan(70);
    const without = doors.filter((d) => !fs.existsSync(path.join('src/routes', d.split('/')[0], '+layout.server.ts')) || !/<HelpLink|StaffHuddle|<DemoScreen/.test(words(d)));
    expect(without).toEqual([]);
  });
});
