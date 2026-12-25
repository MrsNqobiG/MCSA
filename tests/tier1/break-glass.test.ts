import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F192 (AD-04) — an admin's visit to the distress queue is told to the other admins and looked at by one of them, never by himself. Real database. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 break-glass SKIPPED: databases not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('the break-glass record', () => {
  let b: typeof import('../../src/lib/server/break-glass'), audit: typeof import('../../src/lib/server/audit'), n: typeof import('../../src/lib/server/notifications'), log: typeof import('../../src/lib/server/log-viewer'), owner: pg.Client;
  const one = async (role: string, status = 'none') => { const handle = 'bg_' + randomBytes(5).toString('hex'), id = (await owner.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [handle, role, status])).rows[0].id as string; return { id, accountId: id, handle, role }; };
  const told = async (id: string) => (await n.listNotifications(id)).filter((x) => x.why === 'breakGlass').length;
  beforeAll(async () => {
    [b, audit, n, log] = await Promise.all([import('../../src/lib/server/break-glass'), import('../../src/lib/server/audit'), import('../../src/lib/server/notifications'), import('../../src/lib/server/log-viewer')]);
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect(); return async () => { await owner.query(`DELETE FROM operational.accounts WHERE handle LIKE 'bg\\_%'`); await owner.end(); };
  });

  it('an admin on the distress queue: counted with his reasons and a mark; a moderator there is only doing his work', async () => {
    const [a, other, mod, pro] = [await one('admin'), await one('admin'), await one('moderator'), await one('expert', 'verified')], mark = log.markOf(a.id);
    for (const why of ['nobody on call', 'nobody on call', 'second round']) await audit.auditEvent(a.id, 'review.queue_viewed', { reason: why });
    await audit.auditEvent(mod.id, 'review.queue_viewed', { reason: 'shift' }); await audit.auditEvent(pro.id, 'lockdown.break_glass', { lockdownId: 'x', role: 'expert' });
    const list = await b.toLookAt(other), mine = list.find((u) => u.mark === mark)!;
    expect(mine).toMatchObject({ kind: 'distress_queue', role: 'Admin', count: 3, mine: false, late: false }); expect(mine.reasons.sort()).toEqual(['nobody on call', 'second round']);
    expect(list.map((u) => u.mark)).not.toContain(log.markOf(mod.id)); expect(list.find((u) => u.mark === log.markOf(pro.id))).toMatchObject({ kind: 'lockdown', count: 1 }); expect(JSON.stringify(list)).not.toContain(a.handle); expect(JSON.stringify(list)).not.toContain(a.id);
    await expect(b.toLookAt(mod)).rejects.toThrow('forbidden');

    // never by himself, only with a note, and never for a visit that came after the page was opened
    expect((await b.toLookAt(a)).find((u) => u.mark === mark)?.mine).toBe(true); expect(await b.lookedAt(a, mine.key, mine.upto, 'fine')).toEqual({ ok: false, reason: 'own' });
    expect(await b.lookedAt(other, mine.key, mine.upto, ' ')).toEqual({ ok: false, reason: 'bad_note' }); expect(await b.lookedAt(mod, mine.key, mine.upto, 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await b.lookedAt(other, mine.key, '1; drop', 'x')).toEqual({ ok: false, reason: 'gone' });
    await audit.auditEvent(a.id, 'review.queue_viewed', { reason: 'late visit' });
    expect((await Promise.all([b.lookedAt(other, mine.key, mine.upto, 'Asked him'), b.lookedAt(other, mine.key, mine.upto, 'Asked him')])).filter((r) => r.ok)).toHaveLength(1);
    expect((await b.toLookAt(other)).find((u) => u.mark === mark)).toMatchObject({ count: 1, reasons: ['late visit'] }); expect((await b.lookedAtBefore(other)).find((l) => l.mark === mark)).toMatchObject({ uses: 3, note: 'Asked him', by: log.markOf(other.id) });
    await expect(owner.query('UPDATE operational.break_glass_reviews SET reviewed_by = actor_id WHERE actor_id = $1', [a.id])).rejects.toThrow(/check/);
  });

  it('newest first by number: as text, entry 1000 would come before entry 999', async () => {
    const src = (await import('node:fs')).readFileSync('src/lib/server/break-glass.ts', 'utf8'); expect(src).toContain('ORDER BY log.id DESC'); expect(src).not.toMatch(/ORDER BY id\b/);
  });

  it('the other admins are told once until somebody has looked, then again for a new visit', async () => {
    const [a, other] = [await one('admin'), await one('admin')], visit = () => audit.auditEvent(a.id, 'review.queue_viewed', { reason: 'synthetic' });
    // whatever other tests left waiting is told to both first, so what follows is this visit alone
    await b.tellBreakGlass(); let before = -1; await expect.poll(async () => { const x = await told(a.id), same = x === before && x === (await told(other.id)); before = x; return same; }, { interval: 200 }).toBe(true);
    await visit(); await b.tellBreakGlass(); await expect.poll(() => told(other.id)).toBe(before + 1); expect(await told(a.id)).toBe(before); // never told about himself
    const row = async () => (await owner.query('SELECT told_to FROM operational.break_glass_told WHERE actor_id = $1', [a.id])).rows[0].told_to, first = await row();
    await visit(); await b.tellBreakGlass(); expect(await row()).toBe(first); // still waiting: no second line
    const u = (await b.toLookAt(other)).find((x) => x.mark === log.markOf(a.id))!; expect(await b.lookedAt(other, u.key, u.upto, 'ok')).toEqual({ ok: true });
    await visit(); await b.tellBreakGlass(); expect(BigInt(await row())).toBeGreaterThan(BigInt(first));
  });
});
