import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';

/** F436 (GM-12, GM-33) — a conversation that was theirs only through the pairing is read-only while they don't walk together. Real database, synthetic men. */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 walk-over SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('writing to each other after the pairing', () => {
  let id: typeof import('../../src/lib/server/identity'), dm: typeof import('../../src/lib/server/dm'), rep: typeof import('../../src/lib/server/reports'), sb: typeof import('../../src/lib/server/grootman-step-back');
  let op: pg.Pool;
  type Man = { id: string; handle: string };
  const join = async (): Promise<Man> => {
    const handle = 'V_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const staff = async (role: string) => { const s = await join(); await op.query('UPDATE operational.accounts SET role = $2 WHERE id = $1', [s.id, role]); return { accountId: s.id, role }; };
  const pair = async (before = false) => {
    const [man, g] = [await join(), await join()];
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, source, created) VALUES ($1, $2, 'test', now() - interval '1 day')`, [man.id, g.id]);
    const t = (await op.query(`INSERT INTO operational.dm_threads (a_id, b_id, opened_by, created_at) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1, now() - make_interval(days => $3)) RETURNING id`, [man.id, g.id, before ? 5 : 0])).rows[0].id as string;
    return { man, g, t };
  };
  const both = async (p: { man: Man; g: Man; t: string }) => [await dm.send(p.man.id, p.t, 'synthetic a'), await dm.send(p.g.id, p.t, 'synthetic b')].map((r) => (r.ok ? 'sent' : r.reason));
  const decide = async (g: Man) => { const mod = await staff('moderator'); await op.query(`UPDATE operational.reports SET status = 'kept', decided_at = now(), decision_note = 'synthetic', decided_by = $2 WHERE lower(target_ref) = lower($1)`, [g.handle, mod.accountId]); };
  beforeAll(async () => {
    [id, dm, rep, sb] = await Promise.all([import('../../src/lib/server/identity'), import('../../src/lib/server/dm'), import('../../src/lib/server/reports'), import('../../src/lib/server/grootman-step-back')]);
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    return async () => { await op.end(); };
  });

  it('while a report about him is open neither can write, also a new conversation, a change or an answer sent late; both still read and delete; decided, it opens again', async () => {
    const p = await pair(), first = await dm.send(p.g.id, p.t, 'synthetic first'); if (!first.ok) throw new Error('send');
    expect(await dm.messages(p.g.id, p.t)).toMatchObject({ met: 'grootman', readOnly: false, pair: { his: true } }); expect(await dm.messages(p.man.id, p.t)).toMatchObject({ pair: { his: false } });
    await rep.fileReport(p.man.id, { kind: 'member', ref: p.g.handle });
    expect(await both(p)).toEqual(['not_walking', 'not_walking']); expect(await dm.openThread(p.g.id, p.man.handle)).toEqual({ ok: false, reason: 'not_walking' });
    expect(await dm.editMessage(p.g.id, p.t, first.id, 'synthetic other')).toEqual({ ok: false, reason: 'not_walking' });
    const his = await dm.messages(p.g.id, p.t); expect(his).toMatchObject({ readOnly: true, over: true, pair: null, met: null }); expect(his!.messages.map((m) => m.body)).toEqual(['synthetic first']);
    expect(await dm.deleteMessage(p.g.id, p.t, first.id)).toEqual({ ok: true });
    await decide(p.g); expect(await both(p)).toEqual(['sent', 'sent']); expect((await dm.messages(p.man.id, p.t))!.readOnly).toBe(false);
  });

  it('the pairing ended, by a person or by either of them: read-only', async () => {
    const p = await pair(), admin = await staff('admin'); await rep.fileReport(p.man.id, { kind: 'member', ref: p.g.handle });
    expect(await sb.endRole(admin, p.g.handle, 'synthetic')).toBe(true); await decide(p.g); expect(await both(p)).toEqual(['not_walking', 'not_walking']);
    const q = await pair(); await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [q.g.id]); expect(await both(q)).toEqual(['not_walking', 'not_walking']);
    // walking together again opens it
    await op.query(`UPDATE operational.mentorship SET status = 'active' WHERE grootman_id = $1`, [q.g.id]); expect(await both(q)).toEqual(['sent', 'sent']);
    // the day of the pairing moves when they are paired again (grootman-match.ts); what they wrote the first time is still from the pairing
    await op.query(`UPDATE operational.dm_threads SET created_at = now() - interval '1 hour' WHERE id = $1`, [q.t]); await op.query(`UPDATE operational.mentorship SET created = now(), captured_at = now() - interval '1 day' WHERE grootman_id = $1`, [q.g.id]);
    await rep.fileReport(q.man.id, { kind: 'member', ref: q.g.handle }); expect(await both(q)).toEqual(['not_walking', 'not_walking']);
  });

  it('what they had without the pairing stays theirs: a conversation from before it, or a crew they share; men who never walked together are untouched', async () => {
    const old = await pair(true); await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [old.g.id]); expect(await both(old)).toEqual(['sent', 'sent']);
    const p = await pair(); await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE grootman_id = $1`, [p.g.id]);
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }), crew = 'k-' + randomBytes(5).toString('hex');
    await owner.query(`INSERT INTO operational.rooms (id, name, description, sensitive, tier) VALUES ($1, 'Synthetic crew', 'x', true, 'crew')`, [crew]);
    await owner.query(`INSERT INTO operational.crews (id, code, name, theme, language, huddle_time, huddle_weekday, huddle_minute, status, charter_version) VALUES ($1, $2, 'Synthetic crew', 'fatherhood', 'English', 'evening', 1, 1080, 'open', 'v0')`, [crew, randomBytes(8).toString('hex').toUpperCase().replace(/[^A-Z2-9]/g, 'Z').slice(0, 8)]);
    for (const m of [p.man, p.g]) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'v0')`, [crew, m.id]);
    await owner.end();
    expect(await both(p)).toEqual(['sent', 'sent']);
    const [a, b] = [await join(), await join()], t = (await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $1) RETURNING id', [a.id, b.id])).rows[0].id;
    expect(await both({ man: a, g: b, t })).toEqual(['sent', 'sent']);
  });
});
