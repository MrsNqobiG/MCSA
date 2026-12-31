import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F173 (N12) — events staff post; who is coming is private; a called-off event is told. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 events SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('events', () => {
  let ev: typeof import('../../src/lib/server/events'), owner: pg.Client, admin: { accountId: string; role: string };
  const one = async (role: string) => { const id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['ev_' + randomBytes(4).toString('hex'), role])).rows[0].id as string; return { accountId: id, role }; };
  const HOUR = 3_600_000, made = (over = {}) => ({ kind: 'braai' as const, title: 'Braai ' + randomBytes(3).toString('hex'), about: 'Bring your own meat, we bring the fire.', host: 'MCSA team', province: 'Gauteng', place: 'The park', tickets: null, from: new Date(Date.now() + 24 * HOUR), to: new Date(Date.now() + 27 * HOUR), ...over });
  beforeAll(async () => {
    ev = await import('../../src/lib/server/events'); owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = await one('admin');
    return async () => { await owner.query('DELETE FROM operational.events WHERE posted_by = $1', [admin.accountId]); await owner.end(); };
  });

  it('only an admin posts, calls off or reads the count', async () => {
    for (const r of ['member', 'moderator', 'expert']) { const x = await one(r); await expect(ev.postEvent(x, made())).rejects.toThrow('forbidden'); await expect(ev.callOffEvent(x, admin.accountId, 'rain')).rejects.toThrow('forbidden'); await expect(ev.staffEvents(r)).rejects.toThrow('forbidden'); }
  });

  it('he says yes and only he reads it; staff read a number; twice is once; he can take it back', async () => {
    const id = await ev.postEvent(admin, made()), [a, b] = [await one('member'), await one('member')];
    expect(await ev.setComing(a.accountId, id, true)).toBe(true); expect(await ev.setComing(a.accountId, id, true)).toBe(true);
    expect((await ev.oneEvent(a.accountId, id))!.coming).toBe(true); expect((await ev.oneEvent(b.accountId, id))!.coming).toBe(false); expect((await ev.oneEvent(null, id))!.coming).toBe(false);
    const row = (await ev.staffEvents('admin')).find((e) => e.id === id)!; expect(row.count).toBe(1); expect(JSON.stringify(row)).not.toContain(a.accountId);
    expect(await ev.eventsExport(a.accountId)).toHaveLength(1); expect(await ev.eventsExport(b.accountId)).toEqual([]);
    expect(await ev.setComing(a.accountId, id, false)).toBe(true); expect((await ev.staffEvents('admin')).find((e) => e.id === id)!.count).toBe(0);
  });

  it('his province and online show; another province does not; a past one is gone and takes no yes', async () => {
    const [gp, wc, net] = await Promise.all([ev.postEvent(admin, made()), ev.postEvent(admin, made({ province: 'Western Cape' })), ev.postEvent(admin, made({ province: null, place: null, kind: 'talk' }))]);
    const old = await ev.postEvent(admin, made({ from: new Date(Date.now() - 5 * HOUR), to: new Date(Date.now() - 2 * HOUR) })), m = await one('member');
    const ids = (await ev.nextEvents(m.accountId, 'Gauteng', null)).map((e) => e.id); expect(ids).toEqual(expect.arrayContaining([gp, net])); expect(ids).not.toContain(wc); expect(ids).not.toContain(old);
    expect((await ev.nextEvents(null, null, 'talk')).every((e) => e.kind === 'Talk')).toBe(true); expect(await ev.setComing(m.accountId, old, true)).toBe(false);
  });

  it('called off: once, the men coming are told, it stays on the list, nobody new says yes', async () => {
    const id = await ev.postEvent(admin, made()), [a, b] = [await one('member'), await one('member')]; await ev.setComing(a.accountId, id, true);
    expect(await ev.callOffEvent(admin, id, 'Heavy rain.')).toBe(true); expect(await ev.callOffEvent(admin, id, 'Again')).toBe(false);
    const told = async (m: { accountId: string }) => (await owner.query(`SELECT ref FROM operational.notifications WHERE account_id = $1 AND why = 'eventOff'`, [m.accountId])).rows;
    await expect.poll(() => told(a)).toEqual([{ ref: id }]); expect(await told(b)).toEqual([]);
    expect((await ev.nextEvents(b.accountId, null, null)).find((e) => e.id === id)!.off).toBe('Heavy rain.'); expect(await ev.setComing(b.accountId, id, true)).toBe(false);
  });

  it('a week after it ends the names go; deleting his account takes his yes with it', async () => {
    const id = await ev.postEvent(admin, made()), keep = await ev.postEvent(admin, made()), m = await one('member'), n = await one('member');
    for (const e of [id, keep]) await ev.setComing(m.accountId, e, true); await ev.setComing(n.accountId, keep, true);
    await owner.query(`UPDATE operational.events SET starts_at = now() - interval '9 days', ends_at = now() - interval '8 days' WHERE id = $1`, [id]); await ev.forgetWhoCame();
    expect((await owner.query('SELECT event_id FROM operational.event_coming WHERE account_id = $1', [m.accountId])).rows).toEqual([{ event_id: keep }]);
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [n.accountId]); expect((await ev.staffEvents('admin')).find((e) => e.id === keep)!.count).toBe(1);
  });

  it('the code: only while it runs and 15 minutes in, once, counts as showing up only if Man Power is on', async () => {
    const id = await ev.postEvent(admin, made()), [a, b] = [await one('member'), await one('member')], code = (await ev.staffEvents('admin')).find((e) => e.id === id)!.code!; expect(code).toMatch(/^[A-HJ-NP-Z2-9]{6}$/);
    expect(JSON.stringify(await ev.oneEvent(a.accountId, id))).not.toContain(code); // a man never gets the code from us
    const at = (from: number, to: number) => owner.query(`UPDATE operational.events SET starts_at = now() + make_interval(mins => $2), ends_at = now() + make_interval(mins => $3) WHERE id = $1`, [id, from, to]);
    expect(await ev.checkInAt(a.accountId, id, code)).toEqual({ ok: false, reason: 'not_open' }); await at(-10, 60); expect(await ev.checkInAt(a.accountId, id, code)).toEqual({ ok: false, reason: 'not_open' });
    await at(-20, 60); expect(await ev.checkInAt(a.accountId, id, code === 'AAAAAA' ? 'BBBBBB' : 'AAAAAA')).toEqual({ ok: false, reason: 'wrong_code' });
    await (await import('../../src/lib/server/man-power')).setManPower(a.accountId, { on: true });
    expect(await ev.checkInAt(a.accountId, id, ` ${code.slice(0, 3).toLowerCase()}-${code.slice(3)}`)).toMatchObject({ ok: true, earned: { points: 5, did: 'showing up' } });
    expect(await ev.checkInAt(a.accountId, id, code)).toEqual({ ok: false, reason: 'already' }); expect(await ev.checkInAt(b.accountId, id, code)).toEqual({ ok: true, earned: null });
    expect((await ev.staffEvents('admin')).find((e) => e.id === id)).toMatchObject({ count: 2, here: 2 }); expect(await ev.eventsExport(b.accountId)).toMatchObject([{ wasThere: true }]);
    await at(-90, -5); expect(await ev.checkInAt((await one('member')).accountId, id, code)).toMatchObject({ ok: true }); // F500: typed in the hall, sent a little later
    await at(-1600, -1445); expect(await ev.checkInAt((await one('member')).accountId, id, code)).toEqual({ ok: false, reason: 'not_open' });
  });

  it('the calendar file: safe text, short lines, nothing about him', async () => {
    const id = await ev.postEvent(admin, made({ title: 'Talk; about, work\\life ' + 'é'.repeat(50), place: 'Hall 1\nATTENDEE:x' })), m = await one('member'); await ev.setComing(m.accountId, id, true);
    const f = ev.calendarFile((await ev.oneEvent(m.accountId, id))!), all = f.replace(/\r\n /g, ''); expect(all).toContain('SUMMARY:Talk\\; about\\, work\\\\life'); expect(all.split('\r\n').some((l) => l.startsWith('ATTENDEE'))).toBe(false);
    expect(f.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)).toBe(true); expect(f).not.toContain(m.accountId); expect(all).toMatch(/DTSTART:\d{8}T\d{6}Z/);
  });
});
