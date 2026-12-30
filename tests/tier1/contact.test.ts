import { describe, it, expect, beforeAll, vi } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

/** F38 (ST-27): a note to the team is his alone, counts once, is answered once, and the read is in his own log. Real database. */
describe.skipIf(!process.env.PG_URL_OPERATIONAL || !process.env.PG_URL_OWNER)('Contact us (Tier 1)', () => {
  let id: typeof import('../../src/lib/server/identity'), auth: typeof import('../../src/lib/server/auth'), c: typeof import('../../src/lib/server/contact'), rights: typeof import('../../src/lib/server/rights'), log: typeof import('../../src/lib/server/access-log'), owner: pg.Client;
  beforeAll(async () => {
    id = await import('../../src/lib/server/identity'); auth = await import('../../src/lib/server/auth'); c = await import('../../src/lib/server/contact'); rights = await import('../../src/lib/server/rights'); log = await import('../../src/lib/server/access-log');
    owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await owner.connect();
    return () => owner.end();
  });
  const man = async () => {
    const r = (await id.signUp({ handle: 'ct_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] })) as { sessionId: string };
    return (await auth.getSession(r.sessionId))!.accountId;
  };
  const note = (words = 'The page froze ' + randomBytes(4).toString('hex')) => ({ ref: randomUUID(), topic: 'broken' as const, words });

  it('is kept encrypted, counts once when sent twice, and is seen by nobody else', async () => {
    const a = await man(), b = await man(), n = note();
    expect(await c.sendNote(a, n)).toEqual({ ok: true });
    expect(await c.sendNote(a, n)).toEqual({ ok: true });
    expect((await c.myNotes(a)).map((x) => [x.words, x.answer])).toEqual([[n.words, null]]);
    expect(await c.myNotes(b)).toEqual([]);
    const raw = (await owner.query('SELECT body_enc FROM operational.contact_notes WHERE account_id = $1', [a])).rows[0].body_enc as Buffer;
    expect(raw.toString('latin1')).not.toContain(n.words);
    expect(await c.deleteNote(b, { id: (await c.myNotes(a))[0].id })).toBe(false);
    expect(await c.deleteNote(b, { ref: n.ref })).toBe(false);
    expect(JSON.stringify((await rights.exportData(a)).whatYouWroteToTheTeam)).toContain(n.words);
  });

  it('L942: the desk shows fifty of each at most, so lost notes never fill it; it opens also when the record of who was told cannot be read', async () => {
    const a = await man(), admin = { accountId: await man(), role: 'admin' }, { seal } = await import('../../src/lib/server/crypto');
    const add = async (lost: boolean) => { const n = randomUUID(); await owner.query(`INSERT INTO operational.contact_notes (id, account_id, topic, body_enc, client_ref, captured_at) VALUES ($1, $2, 'idea', $3, $4, $5)`, [n, a, lost ? randomBytes(60) : seal('contact.note.body', n, 'SYNTH'), randomUUID(), lost ? '2001-01-01' : '2001-01-02']); return n; };
    // other test files may have left a lost note whose man was told: counted only while the record can't be read
    const elsewhere = Number((await owner.query(`SELECT count(DISTINCT n.id)::int AS n FROM operational.contact_notes n WHERE n.answered_at IS NULL AND n.id::text = ANY($1)`,
      [(await (await import('../../src/lib/server/db')).getPool('audit').query(`SELECT meta->>'noteId' AS id FROM audit.log WHERE event_type = 'contact.lost_told'`)).rows.map((r) => r.id)])).rows[0].n);
    try {
      for (let i = 0; i < 51; i++) await add(true);
      const first = await c.contactDesk(admin);
      expect([first.lost.length, first.lost.every((n) => !n.told)]).toEqual([50, true]);
      for (let i = 0; i < 51; i++) await add(false);
      expect((await c.contactDesk(admin)).notes).toHaveLength(50);
      expect(first.more, 'one was not told and is not shown').toBe(true);
      const ids = (await owner.query('SELECT id FROM operational.contact_notes WHERE account_id = $1 ORDER BY id', [a])).rows.length; expect(ids).toBe(102);
      const waiting = await c.contactWaiting(), one = first.lost[0].id;
      const ops = (await import('../../src/lib/server/db')).getPool('operational'), realOp = ops.connect.bind(ops);
      const full = vi.spyOn(ops, 'connect').mockImplementation((async () => { const t = await realOp(), ask = t.query.bind(t) as (s: string, p?: unknown[]) => Promise<unknown>; return { query: (sql: string, p?: unknown[]) => (/INSERT INTO operational\.notifications/.test(sql) ? Promise.reject(new Error('down')) : ask(sql, p)), release: (e?: Error) => t.release(e) }; }) as never);
      const toldRows = async () => (await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1`, [a])).rows[0].n;
      try { await expect(c.tellLost(admin.accountId, one), 'his line could not be stored: not told').rejects.toThrow('down'); } finally { full.mockRestore(); }
      expect([(await c.contactDesk(admin)).lost.find((n) => n.id === one)?.told, await toldRows(), await c.contactWaiting()]).toEqual([false, 0, waiting]);
      expect([await c.tellLost(admin.accountId, one), await toldRows()], 'the next press tells him').toEqual([true, 1]);
      expect(await c.contactWaiting(), 'nothing more a person can do').toBe(waiting - 1);
      const after = await c.contactDesk(admin);
      expect([after.lost.length, after.lost.some((n) => n.id === one), after.more], 'those not told come first').toEqual([50, false, false]);
      await owner.query('UPDATE operational.contact_notes SET body_enc = $2 WHERE id = $1', [one, seal('contact.note.body', one, 'SYNTH open again')]);
      expect(await c.contactWaiting(), 'its words open again: a person can answer it').toBe(waiting);
      const pool = (await import('../../src/lib/server/db')).getPool('audit'), real = pool.query.bind(pool);
      const down = vi.spyOn(pool, 'query').mockImplementation(((sql: string, p: unknown[]) => (/lost_told/.test(sql) ? Promise.reject(new Error('down')) : real(sql, p))) as never);
      try { const d = await c.contactDesk(admin); expect([d.lost.length, d.lost[0].told]).toEqual([50, false]); expect(await c.tellLost(admin.accountId, d.lost[0].id), 'not known: told twice at worst, never not at all').toBe(true); expect(await c.contactWaiting(), 'not known: all are counted').toBe(waiting + elsewhere); } finally { down.mockRestore(); }
    } finally { await owner.query('DELETE FROM operational.contact_notes WHERE account_id = $1', [a]); }
  });

  it('L942: lost notes that were told never hide a newer one that opens, however many; two presses tell him once', async () => {
    const a = await man(), admin = { accountId: await man(), role: 'admin' }, { seal } = await import('../../src/lib/server/crypto'), words = 'SYNTH newer ' + randomUUID();
    const add = async (body: (id: string) => Buffer) => { const n = randomUUID(); await owner.query(`INSERT INTO operational.contact_notes (id, account_id, topic, body_enc, client_ref, captured_at) VALUES ($1, $2, 'idea', $3, $4, '1999-01-01')`, [n, a, body(n), randomUUID()]); return n; };
    const line = async () => (await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1`, [a])).rows[0].n;
    try {
      const lost: string[] = []; for (let i = 0; i < 7; i++) lost.push(await add(() => randomBytes(60)));
      expect([(await Promise.all([c.tellLost(admin.accountId, lost[0]), c.tellLost(admin.accountId, lost[0].toUpperCase())])).sort(), await line()], 'a second press').toEqual([[false, true], 1]);
      expect((await owner.query(`SELECT kind, why FROM operational.notifications WHERE account_id = $1`, [a])).rows, 'who it is from, and what about').toEqual([{ kind: 'System', why: 'contact' }]);
      const opens = await add((n) => seal('contact.note.body', n, words)); expect([await c.tellLost(admin.accountId, opens), await line()], 'a note that opens is not lost: nothing is said').toEqual([false, 1]); await owner.query('DELETE FROM operational.contact_notes WHERE id = $1', [opens]);
      const record = await (await import('../../src/lib/server/db')).getPool('audit').query(`SELECT 1 FROM audit.log WHERE event_type = 'contact.lost_told' AND meta->>'noteId' = $1`, [lost[0]]); expect(record.rowCount).toBe(1);
      for (const id of lost.slice(1)) expect(await c.tellLost(admin.accountId, id)).toBe(true);
      await add((n) => seal('contact.note.body', n, words)); // same moment as the lost ones: the id decides which comes first
      const desk = await c.contactDesk(admin, 3);
      expect([desk.notes.filter((n) => n.words === words).length, desk.lost.filter((n) => lost.includes(n.id)).length]).toEqual([1, 7]);
    } finally { await owner.query('DELETE FROM operational.contact_notes WHERE account_id = $1', [a]); }
  });

  it('L942: many presses at the same moment, for one note or for six: every one is answered, and no connection stays behind', async () => {
    const a = await man(), admin = await man(), ops = (await import('../../src/lib/server/db')).getPool('operational'), made: string[] = [];
    for (let i = 0; i < 7; i++) made.push((await owner.query(`INSERT INTO operational.contact_notes (id, account_id, topic, body_enc, client_ref) VALUES ($1, $2, 'idea', $3, $4) RETURNING id`, [randomUUID(), a, randomBytes(60), randomUUID()])).rows[0].id);
    try {
      expect((await Promise.all(Array.from({ length: 6 }, () => c.tellLost(admin, made[0])))).filter(Boolean), 'one note').toEqual([true]);
      expect(await Promise.all(made.slice(1).map((id) => c.tellLost(admin, id))), 'six notes').toEqual(Array(6).fill(true));
      expect((await owner.query(`SELECT count(*)::int AS n FROM operational.notifications WHERE account_id = $1`, [a])).rows[0].n).toBe(7);
      expect([ops.idleCount === ops.totalCount, (await owner.query(`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`)).rows[0].n]).toEqual([true, 0]);
    } finally { await owner.query('DELETE FROM operational.contact_notes WHERE account_id = $1', [a]); }
  });

  it('L942: the lock could not be given back: that connection is closed, so the lock goes with it', async () => {
    const admin = await man(), ops = (await import('../../src/lib/server/db')).getPool('operational'), { vi } = await import('vitest');
    const real = await ops.connect(), was = real.query.bind(real) as (...a: unknown[]) => Promise<unknown>, gone = vi.spyOn(real, 'release');
    const hand = vi.spyOn(ops, 'connect').mockImplementation((async () => real) as never), fault = new Error('gone');
    real.query = (async (...x: unknown[]) => { if (String(x[0]).includes('advisory_unlock')) throw fault; return was(...x); }) as never;
    try { expect(await c.tellLost(admin, randomUUID())).toBe(false); expect(gone.mock.calls).toEqual([[fault]]); } finally { hand.mockRestore(); }
    expect((await owner.query(`SELECT count(*)::int AS n FROM pg_locks WHERE locktype = 'advisory' AND database = (SELECT oid FROM pg_database WHERE datname = current_database())`)).rows[0].n).toBe(0);
  });

  it('two sent at the same moment never pass five waiting', async () => {
    const a = await man();
    const all = await Promise.all(Array.from({ length: 8 }, () => c.sendNote(a, note())));
    expect(all.filter((r) => r.ok)).toHaveLength(5);
  });

  it('an admin reads and answers it once; he is told, and sees who read it by role', async () => {
    const a = await man(), admin = await man(), n = note();
    await c.sendNote(a, n);
    const before = await c.contactWaiting();
    const [seen] = (await c.contactDesk({ accountId: admin, role: 'admin' })).notes.filter((x) => x.words === n.words);
    expect((await log.accessLogFor(a)).map((l) => l.purpose)).toEqual(['read what you wrote to the team, to answer it']);
    expect((await Promise.all([c.answerNote(admin, seen.id, 'Fixed now.'), c.answerNote(admin, seen.id, 'Also fixed.')])).filter(Boolean)).toHaveLength(1);
    expect(await c.contactWaiting()).toBe(before - 1);
    expect((await c.myNotes(a))[0].answer).toMatch(/ixed/);
    await expect.poll(async () => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND why = 'contact'`, [a])).rows).toEqual([{ text: 'MCSA answered what you wrote to us.' }]);
    expect(await c.deleteNote(a, { ref: n.ref })).toBe(true);
    expect(await c.myNotes(a)).toEqual([]);
  });

  it('a man on his way out is not on the desk', async () => {
    const a = await man(), admin = await man(), n = note();
    await c.sendNote(a, n); await rights.requestDeletion(a);
    expect((await c.contactDesk({ accountId: admin, role: 'admin' })).notes.map((x) => x.words)).not.toContain(n.words);
  });
});
