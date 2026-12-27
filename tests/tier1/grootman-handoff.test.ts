import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import fs from 'node:fs';
import { randomBytes, randomUUID } from 'node:crypto';
import cfg from '../../config/grootman-handoff.v0.json';

/** GM-25, GM-26 — Tier 1, real database, synthetic words only. */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT'].every((n) => process.env[`PG_URL_${n}`]);
if (!HAVE_DB) console.error('TIER-1 grootman-handoff SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('a grootman hands over', () => {
  let h: typeof import('../../src/lib/server/grootman-handoff'), id: typeof import('../../src/lib/server/identity'), op: pg.Pool, au: pg.Pool;
  const c = cfg as { messageOn: boolean };
  const man = async () => {
    const r = await id.signUp({ handle: 'G_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return r.accountId;
  };
  const pair = async () => { const g = await man(), m = await man(); return { g, m, pairing: (await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id, status) VALUES ($1, $2, 'active') RETURNING id`, [m, g])).rows[0].id as string }; };
  const between = async (g: string) => (await op.query('SELECT 1 FROM operational.dm_messages WHERE sender_id = $1', [g])).rowCount;
  beforeAll(async () => {
    // the real limits, not the test-only x10 (as signin-step.test.ts)
    vi.doMock('$lib/server/private-env.js', () => ({ env: new Proxy({}, { get: (_t, k) => (k === 'RATE_LIMIT_MULTIPLIER' ? '1' : process.env[k as string]), has: (_t, k) => k in process.env || k === 'RATE_LIMIT_MULTIPLIER', ownKeys: () => [...new Set([...Object.keys(process.env), 'RATE_LIMIT_MULTIPLIER'])], getOwnPropertyDescriptor: () => ({ enumerable: true, configurable: true }) }) }));
    [h, id] = await Promise.all([import('../../src/lib/server/grootman-handoff'), import('../../src/lib/server/identity')]);
    [op, au] = ['OPERATIONAL', 'AUDIT'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
  });
  beforeEach(() => { c.messageOn = true; });
  afterAll(async () => { c.messageOn = false; await Promise.all([op, au].map((p) => p?.end())); });

  it('offers every support line on the help card, exactly as it stands there, and not the two for danger', async () => {
    const { crisisLines } = await import('../../src/lib/generated/crisis-lines');
    expect(h.supportLines).toEqual(crisisLines.filter((l) => l.name !== 'Police' && l.name !== 'Ambulance'));
    expect(crisisLines.length - h.supportLines.length).toBe(2);
  });
  it('ships switched off, and then sends nothing', async () => {
    expect(JSON.parse(fs.readFileSync('config/grootman-handoff.v0.json', 'utf8'))).toMatchObject({ messageOn: false });
    c.messageOn = false;
    const { g, pairing } = await pair();
    expect(await h.sendHandoff(g, pairing, randomUUID())).toEqual({ ok: false, reason: 'off' });
    expect(await between(g)).toBe(0);
  });
  it('only to a man he walks with now, whatever the page sends', async () => {
    const a = await pair(), b = await pair();
    expect(await h.sendHandoff(a.g, b.pairing, randomUUID())).toEqual({ ok: false, reason: 'not_his' });
    expect(await h.sendHandoff(a.m, a.pairing, randomUUID())).toEqual({ ok: false, reason: 'not_his' });
    await op.query(`UPDATE operational.mentorship SET status = 'ended' WHERE id = $1`, [a.pairing]);
    expect(await h.sendHandoff(a.g, a.pairing, randomUUID())).toEqual({ ok: false, reason: 'not_his' });
  });
  it('sent once, in the conversation they have, however often he presses', async () => {
    const { g, m, pairing } = await pair(), ref = randomUUID();
    await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $2)', [g, m]);
    for (let i = 0; i < 2; i++) expect(await h.sendHandoff(g, pairing, ref)).toEqual({ ok: true });
    expect(await between(g)).toBe(1);
  });
  it('F308: it counts with the messages he sends (60 in an hour), and past that the next steps are still on the page', async () => {
    const { g, m, pairing } = await pair(), page = await import('../../src/routes/grootman/handoff/+page.server');
    await op.query('INSERT INTO operational.dm_threads (a_id, b_id, opened_by) VALUES (LEAST($1::uuid, $2::uuid), GREATEST($1::uuid, $2::uuid), $2)', [g, m]);
    const press = async (): Promise<any> => { const body = new FormData(); body.set('man', pairing); body.set('ref', randomUUID());
      return (page.actions.default as any)({ locals: { session: { accountId: g, handle: 'x', role: 'member' } }, request: new Request('http://x', { method: 'POST', body }) }); };
    const { limited } = await import('../../src/lib/server/ratelimit'); for (let i = 0; i < 59; i++) await limited(`dm-send:${g}`, 60, 60 * 60 * 1000);
    expect(await press()).toEqual({ sent: true }); expect(await press()).toMatchObject({ status: 429, data: { message: "Not sent. You've sent as many messages as you can this hour. Use the next step." } }); expect(await between(g)).toBe(1);
  });
  it('messages not open between them: it says not sent, and nothing went', async () => {
    const { g, pairing } = await pair(); // a new account has not earned messages yet
    expect(await h.sendHandoff(g, pairing, randomUUID())).toEqual({ ok: false, reason: 'not_sent' });
    expect(await between(g)).toBe(0);
  });
  it('nothing about the man is written down by the card', async () => {
    const { g, m, pairing } = await pair();
    const before = (await au.query('SELECT coalesce(max(chain_seq), 0) AS n FROM audit.log')).rows[0].n;
    await h.sendHandoff(g, pairing, randomUUID());
    expect((await au.query('SELECT 1 FROM audit.log WHERE chain_seq > $1 AND (actor = $2 OR meta::text LIKE $3)', [before, m, `%${m}%`])).rowCount).toBe(0);
    expect(fs.readFileSync('src/lib/server/grootman-handoff.ts', 'utf8')).not.toMatch(/auditEvent|log\.|raiseTicket|raiseWorry|lexicon/);
  });
  it('asking to talk is one note, always the same words, naming no man', async () => {
    const { g } = await pair(), ref = randomUUID();
    expect(await h.askToTalk(g, ref)).toEqual({ ok: true });
    expect(await h.askToTalk(g, ref)).toEqual({ ok: true });
    const notes = await (await import('../../src/lib/server/contact')).myNotes(g);
    expect(notes.map((n) => n.words)).toEqual([cfg.ask]);
  });
});
