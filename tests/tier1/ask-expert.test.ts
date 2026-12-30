import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';
import monitorCfg from '../../config/monitor.v0.json';
import { runDetectors } from '../../src/lib/server/monitor-core.js';
import { onlyOnTestDb } from '../helpers/test-db';

/**
 * Ask an expert (operator, 19, 20 and 31 Oct) — Tier 1, real database, synthetic words only. The guarantees:
 *  - his specific yes comes first; without it nothing is stored, and taking it back closes his questions at once;
 *  - at most 3 open, each to a different kind of professional, held by the DATABASE even when sent at the same moment;
 *  - one answer, never rewritten; a repeat of the same send is one question, and of the same answer one answer;
 *  - only the professional he picked, still verified, can open it: every opening is logged first and he can see it;
 *  - held, or in a lockdown, the professional opens nothing; too many questions pauses questions only, never help requests;
 *  - no words in the audit log, a notification or the raw row; the download has them; account deletion removes them.
 */
const HAVE_DB = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].every((n) => process.env[`PG_URL_${n}`]) && Boolean(process.env.CLINICAL_FIELD_KEY);
onlyOnTestDb(HAVE_DB, 'ask-expert'); // it locks the whole database
if (!HAVE_DB) console.error('TIER-1 ask-expert SKIPPED: database not configured. Not closable on a skip.');

describe.skipIf(!HAVE_DB)('ask an expert', () => {
  let id: typeof import('../../src/lib/server/identity');
  let ask: typeof import('../../src/lib/server/ask-expert');
  let guard: typeof import('../../src/lib/server/decrypt-guard');
  let rights: typeof import('../../src/lib/server/rights');
  let crypto: typeof import('../../src/lib/server/crypto');
  let access: typeof import('../../src/lib/server/access-log');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool, owner: pg.Pool;
  const pros: string[] = [];
  const END = `INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l CROSS JOIN generate_series(1, 2) WHERE l.ended_at IS NULL; UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`;

  type Who = { id: string; handle: string };
  const man = async (): Promise<Who> => {
    const handle = 'Q_' + randomBytes(5).toString('hex');
    const r = await id.signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error('signup failed');
    return { id: r.accountId, handle };
  };
  const pro = async (profession = 'GP'): Promise<Who> => {
    const p = await man();
    await op.query(`UPDATE operational.accounts SET role = 'expert', expert_status = 'verified' WHERE id = $1`, [p.id]);
    await op.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, $2, '6–10', $3)`, [p.id, profession, ['English']]);
    pros.push(p.id);
    return p;
  };
  const WORDS = 'My knee-synthetic aches every night.';
  const send = (m: Who, p: Who, over: Partial<Parameters<typeof ask.askExpert>[0]> = {}) =>
    ask.askExpert({ accountId: m.id, expertHandle: p.handle, text: WORDS, consented: true, clientRef: randomUUID(), ...over });
  const asked = async (m: Who, p: Who) => { const r = await send(m, p); if (!r.ok) throw new Error(r.reason); return r.id; };
  const row = async (q: string) => (await cl.query(`SELECT * FROM clinical.expert_questions WHERE id = $1`, [q])).rows[0];
  const count = async (m: Who) => (await cl.query(`SELECT count(*)::int n FROM clinical.expert_questions WHERE asked_by = $1`, [m.id])).rows[0].n as number;
  const reads = async (p: Who) => (await au.query(`SELECT meta FROM audit.log WHERE actor = $1 AND event_type = 'question.decrypt' ORDER BY id`, [p.id])).rows.map((r) => r.meta);
  const consents = async (m: Who) => (await op.query(`SELECT granted FROM operational.consent_records WHERE account_id = $1 AND purpose = 'ask_expert' ORDER BY id`, [m.id])).rows.map((r) => r.granted);

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    ask = await import('../../src/lib/server/ask-expert');
    guard = await import('../../src/lib/server/decrypt-guard');
    rights = await import('../../src/lib/server/rights');
    crypto = await import('../../src/lib/server/crypto');
    access = await import('../../src/lib/server/access-log');
    [op, cl, au, owner] = ['OPERATIONAL', 'CLINICAL', 'AUDIT', 'OWNER'].map((n) => new pg.Pool({ connectionString: process.env[`PG_URL_${n}`] }));
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER);
    await owner.query(END);
  });
  beforeEach(() => guard._resetForTests());
  afterAll(async () => {
    await owner.query(END);
    await owner.query(`UPDATE operational.staff_holds SET released_at = now(), released_by = gen_random_uuid(), release_note = 'test cleanup' WHERE released_at IS NULL AND account_id = ANY($1::uuid[])`, [pros]);
    await op.query(`UPDATE operational.accounts SET expert_status = 'none', role = 'member' WHERE id = ANY($1::uuid[])`, [pros]);
    guard._setOverallCeilingForTests(null);
    await Promise.all([op.end(), cl.end(), au.end(), owner.end()]);
  });

  it('asks, opens, answers: sealed in the row, no words in the audit log or a notification', async () => {
    const m = await man(), p = await pro();
    const q = await asked(m, p);
    expect((await row(q)).question_enc.toString('latin1')).toMatch(/^MCS2/);
    expect((await ask.questionsFor(p.id)).map((x) => x.id)).toEqual([q]);
    expect(await ask.openQuestion({ id: q, expertId: p.id })).toMatchObject({ ok: true, question: WORDS, answer: null });
    expect(await ask.answerQuestion({ id: q, expertId: p.id, text: 'Rest it-synthetic.' })).toEqual({ ok: true });
    expect(await ask.questionsFor(p.id)).toEqual([]);
    expect(await ask.myQuestions(m.id)).toMatchObject([{ id: q, expert: p.handle, type: 'gp', question: WORDS, answer: 'Rest it-synthetic.' }]);
    const r = await row(q);
    // F112: the sealed bytes and the records are read apart. Sealed bytes are random, so two letters such as "gp" turn up in them by
    // chance now and then (CI, 24 Dec); the words themselves cannot. The records are plain text, and there the short word is looked for too.
    const sealed = [r.question_enc.toString('latin1'), r.answer_enc.toString('latin1')].join('\n');
    const records = [JSON.stringify((await au.query(`SELECT meta FROM audit.log WHERE actor = ANY($1)`, [[m.id, p.id]])).rows),
      JSON.stringify((await op.query(`SELECT text, ref FROM operational.notifications WHERE account_id = ANY($1::uuid[])`, [[m.id, p.id]])).rows)].join('\n');
    expect(sealed).not.toMatch(/synthetic|knee|rest it/i);
    expect(sealed).not.toContain(WORDS);
    expect(records).not.toMatch(/synthetic|knee|gp/i);
    expect(sealed + records).not.toContain(m.handle);
  });

  it('L942: a question that can\'t be opened: he is told, may not answer it, and the man is not shown a read', async () => {
    const m = await man(), p = await pro(), q = await asked(m, p);
    const lost = randomUUID();
    await cl.query(`UPDATE clinical.expert_questions SET question_enc = NULL, withdrawn_at = now() WHERE id = $1`, [q]);
    await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', $4)`, [lost, m.id, p.id, randomBytes(60)]);
    expect(await ask.openQuestion({ id: lost, expertId: p.id })).toEqual({ ok: false, reason: 'unreadable' });
    expect(await ask.answerQuestion({ id: lost, expertId: p.id, text: 'synthetic' }), 'nobody answers words he has not read').toEqual({ ok: false, reason: 'not_opened' });
    expect((await row(lost)).answer_enc).toBeNull();
    expect((await au.query(`SELECT event_type, meta FROM audit.log WHERE actor = $1 AND event_type LIKE 'question.%'`, [p.id])).rows).toEqual([{ event_type: 'question.not_opened', meta: { questionId: lost, reason: null, role: 'expert' } }]);
  });

  it('no yes, no question: nothing is stored; with his yes it is recorded once, with the words he saw', async () => {
    const m = await man(), p = await pro(), p2 = await pro('Psychologist');
    expect(await send(m, p, { consented: false })).toEqual({ ok: false, reason: 'consent' });
    expect([await count(m), await consents(m)]).toEqual([0, []]);
    await asked(m, p); await asked(m, p2);
    expect(await consents(m)).toEqual([true]);
  });

  it('taking his yes back closes his open questions, wipes their words, and shuts the professional out', async () => {
    const m = await man(), p = await pro(), p2 = await pro('Social worker');
    const open = await asked(m, p), done = await asked(m, p2);
    await ask.openQuestion({ id: done, expertId: p2.id });
    await ask.answerQuestion({ id: done, expertId: p2.id, text: 'synthetic answer' });
    await ask.withdrawAskConsent(m.id);
    expect(await row(open)).toMatchObject({ question_enc: null });
    expect(await ask.openQuestion({ id: open, expertId: p.id })).toEqual({ ok: false, reason: 'not_yours' });
    expect(await ask.openQuestion({ id: done, expertId: p2.id })).toEqual({ ok: false, reason: 'not_yours' });
    expect((await ask.myQuestions(m.id)).map((x) => x.id)).toEqual([done]); // the answer he was given stays his
    expect(await consents(m)).toEqual([true, false]);
  });

  it('his withdrawn consent is asked live: a question still open cannot be listed, opened or answered', async () => {
    const m = await man(), p = await pro();
    const q = await asked(m, p);
    await id.recordConsent(m.id, 'ask_expert', false);
    expect(await ask.questionsFor(p.id)).toEqual([]);
    expect((await ask.openQuestion({ id: q, expertId: p.id })).ok).toBe(false);
    expect((await ask.answerQuestion({ id: q, expertId: p.id, text: 'synthetic' })).ok).toBe(false);
  });

  it('one open question per kind of professional, three in all, and he can ask again once one is answered', async () => {
    const m = await man(), gp = await pro(), gp2 = await pro(), psy = await pro('Psychologist'), sw = await pro('Social worker'), pt = await pro('Psychiatrist');
    const first = await asked(m, gp);
    expect(await send(m, gp2)).toEqual({ ok: false, reason: 'one_open' });
    await asked(m, psy); await asked(m, sw);
    expect(await send(m, pt)).toEqual({ ok: false, reason: 'three_open' });
    await ask.openQuestion({ id: first, expertId: gp.id });
    await ask.answerQuestion({ id: first, expertId: gp.id, text: 'synthetic' });
    expect((await send(m, pt)).ok).toBe(true);
  });

  it('four sent at the same moment: the database lets three in; two of the same kind: one', async () => {
    const m = await man();
    const four = await Promise.all(['GP', 'Psychologist', 'Social worker', 'Psychiatrist'].map((x) => pro(x)));
    const got = await Promise.all(four.map((p) => send(m, p)));
    expect(got.filter((r) => r.ok)).toHaveLength(3);
    expect(got.filter((r) => !r.ok)).toEqual([{ ok: false, reason: 'three_open' }]);
    const m2 = await man(), a = await pro(), b = await pro();
    expect((await Promise.all([send(m2, a), send(m2, b)])).filter((r) => r.ok)).toHaveLength(1);
    expect([await count(m), await count(m2)]).toEqual([3, 1]);
  });

  it('the rules hold in the database itself, whatever the app does', async () => {
    const [m, e] = [randomUUID(), randomUUID()];
    const ins = (type: string, by = m, to = e) => cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES (gen_random_uuid(), $1, $2, $3, '\\x01') RETURNING id`, [by, to, type]).then((r) => r.rows[0].id as string);
    const q = await ins('gp');
    await expect(ins('gp')).rejects.toThrow(/one_open_per_type/);
    await expect(ins('lawyer')).rejects.toThrow(/pro_type/);
    await expect(ins('gp', e, e)).rejects.toThrow(/check/);
    await ins('psychologist'); await ins('psychiatrist');
    await expect(ins('social_worker')).rejects.toThrow(/3 questions/);
    const set = (what: string) => cl.query(`UPDATE clinical.expert_questions SET ${what} WHERE id = $1`, [q]);
    await expect(set(`question_enc = '\\x02'`)).rejects.toThrow(/never change/);
    await expect(set(`expert_ref = gen_random_uuid()`)).rejects.toThrow(/never change/);
    await set(`answer_enc = '\\x03', answered_at = now()`);
    await expect(set(`answer_enc = '\\x04'`)).rejects.toThrow(/never changes/);
    await cl.query(`DELETE FROM clinical.expert_questions WHERE asked_by = $1`, [m]);
  });

  it('the same send twice, even together, is one question; other words on a kept page are not lost behind it', async () => {
    const m = await man(), p = await pro();
    const clientRef = randomUUID();
    const [a, b] = await Promise.all([send(m, p, { clientRef }), send(m, p, { clientRef })]);
    const c = await send(m, p, { clientRef });
    expect(a).toEqual(b); expect(c).toEqual(a); expect(a.ok).toBe(true);
    expect(await count(m)).toBe(1);
    expect(await send(m, p, { clientRef, text: 'other synthetic words' })).toEqual({ ok: false, reason: 'one_open' }); // told, not "sent"
    if (a.ok) await ask.withdrawQuestion(m.id, a.id);
    expect(await send(m, p, { clientRef })).toEqual({ ok: false, reason: 'withdrawn' }); // a late copy never brings it back
  });

  it('F70: his phone sends it twice, and the second looked just before the first landed: the same answer, never "one open"', async () => {
    const m = await man(), p = await pro(), clientRef = randomUUID();
    const first = await send(m, p, { clientRef });
    expect(first.ok).toBe(true);
    const pool = (await import('../../src/lib/server/db')).getPool('clinical'), real = pool.query.bind(pool);
    let looks = 0;
    const spy = vi.spyOn(pool, 'query').mockImplementation(((q: string, v: unknown[]) => /client_ref = \$2/.test(q) && ++looks === 1 ? Promise.resolve({ rows: [] }) : real(q, v)) as never);
    try { expect(await send(m, p, { clientRef })).toEqual(first); } finally { spy.mockRestore(); }
    expect(looks, 'it looked again before saying no').toBe(2);
    expect(await count(m)).toBe(1);
  });

  it('one answer: the same words again are the same answer, others are refused, and none after he took it back', async () => {
    const m = await man(), p = await pro(), p2 = await pro('Psychologist');
    const q = await asked(m, p), q2 = await asked(m, p2);
    await ask.openQuestion({ id: q, expertId: p.id });
    guard._resetForTests(); // his opening counts from the record too, after a restart or on another server
    const both = await Promise.all([ask.answerQuestion({ id: q, expertId: p.id, text: 'first' }), ask.answerQuestion({ id: q, expertId: p.id, text: 'second' })]);
    expect(both.filter((r) => r.ok)).toHaveLength(1);
    const kept = (await ask.myQuestions(m.id)).find((x) => x.id === q)!.answer!;
    expect(await ask.answerQuestion({ id: q, expertId: p.id, text: kept })).toEqual({ ok: true });
    expect(await ask.answerQuestion({ id: q, expertId: p.id, text: 'third' })).toEqual({ ok: false, reason: 'answered' });
    expect(await ask.answerQuestion({ id: q, expertId: p.id, text: '  ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await ask.withdrawQuestion(m.id, q)).toBe(false); // answered: it stays
    expect(await ask.withdrawQuestion(m.id, q2)).toBe(true);
    expect(await ask.answerQuestion({ id: q2, expertId: p2.id, text: 'late' })).toEqual({ ok: false, reason: 'not_yours' });
  });

  it('only the professional he picked, while verified: another one, another man and a bad id all get the same no', async () => {
    const m = await man(), p = await pro(), other = await pro(), m2 = await man();
    const q = await asked(m, p);
    const no = { ok: false, reason: 'not_yours' };
    for (const e of [other.id, m2.id, m.id]) {
      expect(await ask.openQuestion({ id: q, expertId: e })).toEqual(no);
      expect(await ask.answerQuestion({ id: q, expertId: e, text: 'x' })).toEqual(no);
    }
    expect(await ask.openQuestion({ id: 'nonsense', expertId: p.id })).toEqual(no);
    expect(await ask.withdrawQuestion(m2.id, q)).toBe(false);
    expect(await ask.myQuestions(m2.id)).toEqual([]);
    expect(await reads(other)).toEqual([]);
    await op.query(`UPDATE operational.accounts SET expert_status = 'pending' WHERE id = $1`, [p.id]);
    expect(await ask.openQuestion({ id: q, expertId: p.id })).toEqual(no);
    expect(await ask.questionsFor(p.id)).toEqual([]);
    expect(await ask.myQuestions(m.id)).toMatchObject([{ id: q, expert: null, question: WORDS }]); // still his to read and take back
  });

  it('who can be asked: verified, one of the four kinds, never himself; empty and too long are refused, never cut', async () => {
    const m = await man(), lawyer = await pro('Lawyer'), p = await pro(), odd = await pro('constructor');
    const not = { ok: false, reason: 'not_available' };
    for (const e of [lawyer, m, odd, { id: '', handle: 'nobody_here' }, { id: '', handle: '../x' }]) expect(await send(m, e)).toEqual(not);
    expect(await ask.askExpert({ accountId: p.id, expertHandle: p.handle, text: 'x', consented: true })).toEqual(not);
    expect(await send(m, p, { text: '   ' })).toEqual({ ok: false, reason: 'empty' });
    expect(await send(m, p, { text: 'x'.repeat(2001) })).toEqual({ ok: false, reason: 'too_long' });
    expect([await count(m), await consents(m)]).toEqual([0, []]);
  });

  it('every opening is logged with no typed reason, and he sees it in "Who has seen my record" without a name', async () => {
    const m = await man(), p = await pro();
    const q = await asked(m, p);
    await ask.openQuestion({ id: q, expertId: p.id }); await ask.openQuestion({ id: q, expertId: p.id });
    expect(await reads(p)).toEqual([{ questionId: q, reason: null, role: 'expert' }, { questionId: q, reason: null, role: 'expert' }]);
    const log = await access.accessLogFor(m.id);
    expect(log).toMatchObject([{ role: 'expert', what: 'expert_question' }]);
    expect(JSON.stringify(log)).not.toMatch(new RegExp(`${p.id}|${p.handle}`));
  });

  /** A question straight into the store from another synthetic man, as many as a busy hour needs. */
  const many = async (p: Who, n: number) => {
    const m = await man();
    await id.recordConsent(m.id, 'ask_expert', true);
    const out: string[] = [];
    for (let i = 0; i < n; i++) {
      const q = randomUUID();
      await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', $4)`, [q, m.id, p.id, crypto.seal('expert.question.content', q, WORDS)]);
      await cl.query(`UPDATE clinical.expert_questions SET answered_at = now(), answer_enc = $2 WHERE id = $1`, [q, crypto.seal('expert.answer.content', q, 'synthetic')]);
      out.push(q);
    }
    return out;
  };
  const helpRead = (p: Who, ticketId = randomUUID()) => guard.beforeDecrypt({ accountId: p.id, role: 'expert' }, { ticketId, reason: 'synthetic', claimed: true });
  const holds = async (p: Who) => (await op.query(`SELECT 1 FROM operational.staff_holds WHERE account_id = $1 AND released_at IS NULL`, [p.id])).rowCount;

  it('past the question limit only questions pause: no hold, and he can still open a help request', async () => {
    const p = await pro(), rate = guard.decryptRate().perWindow;
    const qs = await many(p, rate + 2);
    const open = (q: string) => ask.openQuestion({ id: q, expertId: p.id });
    for (const q of qs.slice(0, rate)) expect((await open(q)).ok).toBe(true);
    expect(await open(qs[rate])).toEqual({ ok: false, reason: 'paused' });
    guard._resetForTests(); // a restart: the audit log alone keeps the count
    expect(await open(qs[rate])).toEqual({ ok: false, reason: 'paused' });
    expect((await open(qs[0])).ok, 'one he already opened').toBe(true);
    expect(await reads(p)).toHaveLength(rate + 1);
    expect(await holds(p)).toBe(0);
    expect((await au.query(`SELECT 1 FROM audit.log WHERE actor = $1 AND event_type = 'question.paused'`, [p.id])).rowCount).toBeGreaterThan(0);
    for (let i = 0; i < rate; i++) expect(await helpRead(p), `help request ${i}`).toEqual({ ok: true }); // the full help-request rate is left
    expect(await helpRead(p)).toEqual({ ok: false, held: true }); // and it still holds the account past 20
    expect(await holds(p)).toBe(1);
    expect(await open(qs[0])).toEqual({ ok: false, reason: 'held' }); // a hold refuses questions too
  });

  it('opening the same question again and again never pauses him, and help-request reads never use up his questions', async () => {
    const p = await pro(), rate = guard.decryptRate().perWindow;
    const [q, q2] = await many(p, 2);
    for (let i = 0; i < rate + 3; i++) expect((await ask.openQuestion({ id: q, expertId: p.id })).ok, `open ${i}`).toBe(true);
    for (let i = 0; i < rate; i++) await helpRead(p);
    expect((await ask.openQuestion({ id: q2, expertId: p.id })).ok).toBe(true);
  });

  it('a limit reached with question opens alone raises the monitor alert', async () => {
    const at = Date.parse('2011-03-01T08:00:00Z') + (randomBytes(2).readUInt16BE(0) % 3000) * 86400e3; // a past hour no other run uses
    for (let i = 0; i < guard.decryptRate().perWindow; i++) await au.query(`INSERT INTO audit.log (at, actor, event_type, meta) VALUES ($1, 'synthetic-q', 'question.decrypt', '{}')`, [new Date(at + i * 1000)]);
    const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    try {
      const got = await runDetectors({ q: (sql: string, a?: unknown[]) => mon.query(sql, a), now: new Date(at + 1800e3), cfg: monitorCfg, only: ['decrypt_volume'] });
      // L942: a key-change run started by another test file is told too, as an alert of its own
      expect(got.filter((a: { summary: { keyRotationRuns?: number } }) => !a.summary.keyRotationRuns)).toMatchObject([{ detector: 'decrypt_volume', summary: { decryptionsInWindow: guard.decryptRate().perWindow } }]);
    } finally { await mon.end(); }
  });

  it('in a lockdown nothing opens: not one word, and no read logged', async () => {
    const m = await man(), p2 = await pro('Psychologist');
    const q2 = await asked(m, p2);
    await owner.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', gen_random_uuid(), 'synthetic')`);
    try {
      expect(await ask.openQuestion({ id: q2, expertId: p2.id })).toEqual({ ok: false, reason: 'lockdown' });
      expect(await reads(p2)).toEqual([]);
    } finally { await owner.query(END); }
  });

  it('when nothing can be counted the question waits: this is not the crisis path', async () => {
    const m = await man(), p = await pro();
    const q = await asked(m, p);
    guard._blindAuditForTests(true);
    try { expect(await ask.openQuestion({ id: q, expertId: p.id })).toEqual({ ok: false, reason: 'try_later' }); } finally { guard._blindAuditForTests(false); }
  });

  it('his download has his questions and answers; asking for deletion shuts the professional out; deletion removes them', async () => {
    const m = await man(), p = await pro();
    const q = await asked(m, p);
    await ask.openQuestion({ id: q, expertId: p.id });
    await ask.answerQuestion({ id: q, expertId: p.id, text: 'synthetic answer' });
    expect((await rights.exportData(m.id)).expertQuestions).toMatchObject([{ type: 'gp', question: WORDS, answer: 'synthetic answer' }]);
    await rights.requestDeletion(m.id);
    expect((await ask.openQuestion({ id: q, expertId: p.id })).ok).toBe(false);
    await op.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [m.id]);
    expect((await rights.purgeDueDeletions()).purged).toContain(m.id);
    expect(await count(m)).toBe(0);
  });
});
