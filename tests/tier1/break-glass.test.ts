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

  it('F484: his visits stay in the review when his role ends, by an admin or by himself; what he does after is not counted', async () => {
    const [a, c, other] = [await one('admin'), await one('admin'), await one('admin')], rr = await import('../../src/lib/server/role-removal'), at = async (id: string) => (await b.toLookAt(other)).find((u) => u.mark === log.markOf(id));
    for (const x of [a, c]) await audit.auditEvent(x.id, 'review.queue_viewed', { reason: 'before he left' });
    expect(await rr.takeRoleAway(other, a.id, 'admin', 'synthetic')).toEqual({ ok: true });
    await owner.query(`UPDATE operational.accounts SET role = 'moderator' WHERE id = $1`, [c.id]); await owner.query(`INSERT INTO operational.staff_step_backs (account_id, was, takes_effect_at, done_at) VALUES ($1, 'admin', now(), now())`, [c.id]);
    await audit.auditEvent(c.id, 'review.queue_viewed', { reason: 'a moderator now' });
    for (const x of [a, c]) expect(await at(x.id)).toMatchObject({ kind: 'distress_queue', role: 'Admin', count: 1, reasons: ['before he left'] });
    await b.tellBreakGlass(); expect((await owner.query('SELECT 1 FROM operational.break_glass_told WHERE actor_id = $1', [a.id])).rowCount).toBe(1);
    const u = (await at(a.id))!; expect(await b.lookedAt(other, u.key, u.upto, 'Asked him')).toEqual({ ok: true }); expect(await at(a.id)).toBeUndefined();
  });

  it('F484: a professional who opened something in a lockdown and left is still looked at', async () => {
    const [pro, other] = [await one('expert', 'verified'), await one('admin')]; await audit.auditEvent(pro.id, 'lockdown.break_glass', { lockdownId: 'x', role: 'expert' });
    await owner.query(`UPDATE operational.accounts SET role = 'member', expert_status = 'none' WHERE id = $1`, [pro.id]);
    expect((await b.toLookAt(other)).find((x) => x.mark === log.markOf(pro.id))).toMatchObject({ kind: 'lockdown', role: 'Professional', count: 1 });
  });

  it('F490: somebody whose account is gone for good never stops the others from being told or looked at', async () => {
    const [gone, a, other] = [await one('expert', 'verified'), await one('admin'), await one('admin')]; await audit.auditEvent(gone.id, 'lockdown.break_glass', { lockdownId: 'x', role: 'expert' });
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [gone.id]); await audit.auditEvent(a.id, 'review.queue_viewed', { reason: 'synthetic' });
    await b.tellBreakGlass(); expect((await owner.query('SELECT 1 FROM operational.break_glass_told WHERE actor_id = $1', [a.id])).rowCount).toBe(1);
    const list = await b.toLookAt(other); expect(list.some((x) => x.mark === log.markOf(gone.id))).toBe(false); expect(list.some((x) => x.mark === log.markOf(a.id))).toBe(true);
  });

  it('F495: thousands of ordinary visits never push an older one out of the review, and only what was on the screen is ticked off', async () => {
    const [pro, busy, other] = [await one('expert', 'verified'), await one('admin'), await one('admin')], at = async (id: string) => (await b.toLookAt(other)).find((u) => u.mark === log.markOf(id));
    await audit.auditEvent(pro.id, 'lockdown.break_glass', { lockdownId: 'x', role: 'expert' }); await audit.auditEvent(busy.id, 'review.queue_viewed', { reason: 'the first one' });
    // through the chain, as every line is
    await owner.query(`INSERT INTO audit.log (actor, event_type, meta) SELECT $1, 'review.queue_viewed', jsonb_build_object('reason', 'reason ' || (i % 12)) FROM generate_series(1, 5100) i`, [busy.id]);
    expect(await at(pro.id)).toMatchObject({ kind: 'lockdown', count: 1 }); const u = (await at(busy.id))!; expect(u).toMatchObject({ count: 5101, moreReasons: 3 }); expect(u.reasons).toHaveLength(10);
    await audit.auditEvent(busy.id, 'review.queue_viewed', { reason: 'later' });
    expect(await b.lookedAt(other, u.key, u.upto, 'Asked him')).toEqual({ ok: true }); expect(await at(busy.id)).toMatchObject({ count: 1, reasons: ['later'], moreReasons: 0 });
  }, 60_000);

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
