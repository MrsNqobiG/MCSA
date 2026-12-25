import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F177 (AD-07) — admins read what staff and the system did; never a man's own entries. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 log-viewer SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the log', () => {
  let v: typeof import('../../src/lib/server/log-viewer'), audit: typeof import('../../src/lib/server/audit'), owner: pg.Client, admin: { accountId: string; role: string };
  const one = async (role: string) => (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash) VALUES ($1, $2, 'x') RETURNING id`, ['lg_' + randomBytes(4).toString('hex'), role])).rows[0].id as string;
  const all = { type: null, role: null, day: null, before: null };
  beforeAll(async () => {
    [v, audit] = await Promise.all([import('../../src/lib/server/log-viewer'), import('../../src/lib/server/audit')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); admin = { accountId: await one('admin'), role: 'admin' };
    return async () => { await owner.end(); };
  });

  it('admins only, with a reason, and the reading itself is the newest line', async () => {
    for (const role of ['member', 'moderator', 'expert']) await expect(v.readLog({ ...admin, role }, all, 'x')).rejects.toThrow('forbidden');
    await expect(v.readLog(admin, all, '  ')).rejects.toThrow('reason_required');
    const r = await v.readLog(admin, { ...all, type: 'audit.log_viewed' }, 'synthetic look'); expect(r.rows[0]).toMatchObject({ what: 'Opened the log', role: 'Admin', reason: 'synthetic look' });
  });

  it("no man's entry, no name, no id; what a professional did as a man is left out too; a reason about a man is not shown", async () => {
    const man = await one('member'), pro = await one('expert'), secret = 'he sounds unsafe ' + randomBytes(3).toString('hex');
    await audit.auditEvent(man, 'question.answered', {}); await audit.auditEvent(pro, 'consent.synthetic_own', {}); await audit.auditEvent(pro, 'clinical.decrypt', { reason: secret, ticketId: man }); await audit.auditEvent('system', 'synthetic.system_event', { reason: secret });
    const mark = (await v.readLog(admin, { ...all, role: 'expert' }, 'look')).rows, text = JSON.stringify((await v.readLog(admin, all, 'look')).rows);
    expect(mark[0]).toMatchObject({ what: 'Opened a help request', role: 'Professional', reason: expect.stringContaining('not shown') }); expect(mark[0].mark).toMatch(/^[0-9a-f]{6}$/);
    for (const x of [man, pro, admin.accountId, secret, 'lg_', 'consent.synthetic_own']) expect(text).not.toContain(x);
    expect((await v.readLog(admin, { ...all, role: 'system' }, 'look')).rows[0]).toEqual({ place: expect.any(String), at: expect.any(String), what: 'Recorded as "synthetic.system_event"', role: 'The system', mark: null, reason: null });
  });

  it('by day in South African time, by kind, and older lines follow without a gap or a repeat', async () => {
    const mod = await one('moderator'); for (let i = 0; i < 52; i++) await audit.auditEvent(mod, 'shift.started', {});
    const f = { ...all, type: 'shift.started', role: 'moderator' as const }, first = await v.readLog(admin, f, 'look'), next = await v.readLog(admin, { ...f, before: first.older }, 'look');
    expect(first.rows).toHaveLength(50); const places = [...first.rows, ...next.rows].map((r) => BigInt(r.place)); expect(new Set(places).size).toBe(places.length); expect(places.every((p, i) => !i || p < places[i - 1])).toBe(true); expect(places.length).toBeGreaterThanOrEqual(52);
    const today = (await owner.query(`SELECT (now() AT TIME ZONE 'Africa/Johannesburg')::date::text AS d`)).rows[0].d; expect((await v.readLog(admin, { ...f, day: today }, 'look')).rows).toHaveLength(50); expect((await v.readLog(admin, { ...f, day: '2020-01-01' }, 'look')).rows).toEqual([]);
  });
});
