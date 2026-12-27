import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * Key rotation, part B: the re-seal tool. Part A moved every writer to the bound MCS2 format, but rows written before it
 * are still v1 (no key id, not bound to their row), and rows sealed under an older key stay under it. The tool reads each
 * stored field, and every value that is not already MCS2 under the active key is opened and sealed anew, bound to its own
 * column and row, under the active key. Each write is a compare-and-swap (a value changed since it was read is left as the
 * writer left it, and counted). A value that cannot be opened is left untouched and counted, and its content, row and
 * account are never logged or written to the audit log: one audit entry per run, counts only.
 * Tier 1: real database, synthetic people and text. The tool runs over the whole database, so every assertion here is
 * about this test's own rows, or about totals that only go one way.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 field-reseal SKIPPED: database not configured. Not closable on a skip.');

const MCS2 = Buffer.from('MCS2', 'latin1');
const keyIdOf = (b: Buffer) => (b.subarray(0, 4).equals(MCS2) ? b[4] : null);
const SECOND_KEY = '5e'.repeat(32); // synthetic

describe.skipIf(!HAVE_DB)('the re-seal tool moves every stored field to MCS2 under the active key (key rotation part B)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let crypto: typeof import('../../src/lib/server/crypto');
  let reseal: typeof import('../../src/lib/server/field-reseal');
  let op: pg.Pool, cl: pg.Pool, au: pg.Pool;
  const join = async (role: 'member' | 'expert' = 'member') => {
    const res = await id.signUp({ handle: 'R_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId as string;
  };
  const v1 = (t: string) => crypto.encryptField(t);

  /** One row in every column, each written in v1 as before part A. Returns how to read each back raw. */
  async function oldRows() {
    const me = await join('expert');
    const ticket = (await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, content_enc, status) VALUES ($1, 'manual', $2, 'open') RETURNING id`, [me, v1('SYNTH old ticket words')])).rows[0].id as string;
    const checkin = (await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app') RETURNING id`, [me, v1('heavy')])).rows[0].id as string;
    const ex = await import('../../src/lib/server/experts');
    expect(await ex.saveProfile(me, { profession: 'Psychologist', years: '3–5', registration: 'placeholder', languages: ['English'] })).toEqual({ ok: true });
    await op.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [me, v1('PS-SYNTH-OLD')]);
    await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2 WHERE id = $1`, [me, v1('SYNTHTOTPSECRET')]);
    const groot = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [me, groot]);
    const gm = await import('../../src/lib/server/grootman');
    const r = await gm.shareGoal(me, { title: 'placeholder', step: 'placeholder', daysShowedUp: 1, consented: true });
    if (!r.ok) throw new Error('share failed');
    await op.query(`UPDATE operational.goal_shares SET title_enc = $2, step_enc = $3, tweak_enc = $4 WHERE id = $1`, [r.shareId, v1('SYNTH old title'), v1('SYNTH old step'), v1('SYNTH old tweak')]);
    const raw = async () => ({
      ticket: (await cl.query(`SELECT content_enc AS b FROM clinical.crisis_tickets WHERE id = $1`, [ticket])).rows[0].b as Buffer,
      mood: (await cl.query(`SELECT mood_enc AS b FROM clinical.checkins WHERE id = $1`, [checkin])).rows[0].b as Buffer,
      registration: (await op.query(`SELECT registration_number_enc AS b FROM operational.expert_profiles WHERE account_id = $1`, [me])).rows[0].b as Buffer,
      totp: (await op.query(`SELECT mfa_totp_enc AS b FROM operational.accounts WHERE id = $1`, [me])).rows[0].b as Buffer,
      title: (await op.query(`SELECT title_enc AS b FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0].b as Buffer,
      step: (await op.query(`SELECT step_enc AS b FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0].b as Buffer,
      tweak: (await op.query(`SELECT tweak_enc AS b FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0].b as Buffer
    });
    const read = async (c: typeof crypto) => {
      const b = await raw();
      return {
        ticket: c.open('crisis.ticket.content', ticket, b.ticket),
        mood: c.open('clinical.checkin.mood', checkin, b.mood).replace(/\0+$/, ''),
        registration: c.open('expert.registration', me, b.registration),
        totp: c.open('auth.totp_secret', me, b.totp),
        title: c.open('grootman.goal.title', r.shareId, b.title),
        step: c.open('grootman.goal.step', r.shareId, b.step),
        tweak: c.open('grootman.goal.tweak', r.shareId, b.tweak)
      };
    };
    return { me, ticket, checkin, shareId: r.shareId, raw, read };
  }
  /** every column a v1 value can lawfully be in (a care message was never v1: its own test is below) */
  const STORED_V1 = ['crisis.ticket.content', 'clinical.checkin.mood', 'expert.registration', 'auth.totp_secret', 'grootman.goal.title', 'grootman.goal.step', 'grootman.goal.tweak'] as const;
  const WORDS = { ticket: 'SYNTH old ticket words', mood: 'heavy', registration: 'PS-SYNTH-OLD', totp: 'SYNTHTOTPSECRET', title: 'SYNTH old title', step: 'SYNTH old step', tweak: 'SYNTH old tweak' };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    crypto = await import('../../src/lib/server/crypto');
    reseal = await import('../../src/lib/server/field-reseal');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    au = new pg.Pool({ connectionString: process.env.PG_URL_AUDIT });
    return async () => { await op.end(); await cl.end(); await au.end(); };
  });

  it('every stored field column is in the tool\'s list, and only those (the MFA half-sign-in token is a cookie, never stored)', () => {
    expect(reseal.COLUMNS.map((c) => c.purpose).sort()).toEqual([...crypto.FIELD_PURPOSES].filter((p) => p !== 'auth.mfa_pending').sort());
  });

  it('--check counts the old rows and writes nothing', async () => {
    const rows = await oldRows();
    const before = await rows.raw();
    const audits = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'field.reseal'`)).rows[0].count);
    const counts = await reseal.resealAll({ check: true });
    for (const p of STORED_V1) expect(counts[p].stale, `${p}: at least this test's old row is counted`).toBeGreaterThanOrEqual(1);
    expect(Object.values(counts).every((c) => c.resealed === 0), 'a check writes nothing').toBe(true);
    expect(await rows.raw(), 'every value as it was').toEqual(before);
    expect(Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'field.reseal'`)).rows[0].count), 'a check is not a run').toBe(audits);
  });

  it('a run re-seals every old value, bound to its own column and row; every reader reads the same words; a second run re-seals nothing', async () => {
    const rows = await oldRows();
    const counts = await reseal.resealAll({ batchSize: 2 }); // pages of two: every page is read, none twice
    for (const p of STORED_V1) expect(counts[p].resealed, p).toBeGreaterThanOrEqual(1);
    const after = await rows.raw();
    for (const [name, b] of Object.entries(after)) expect(keyIdOf(b), `${name}: MCS2 under the active key`).toBe(1);
    expect(await rows.read(crypto)).toEqual(WORDS);
    expect(() => crypto.open('crisis.ticket.content', randomUUID(), after.ticket), 'bound: another row cannot open it').toThrow('field could not be opened');
    expect(after.mood.length, 'an old unpadded mood is padded to the one width as it is re-sealed (L303)').toBe((await import('../../src/lib/server/mood-cipher')).sealMood(randomUUID(), 'okay').length);
    const again = await reseal.resealAll({});
    expect(Object.values(again).every((c) => c.resealed === 0 && c.stale === 0), 'nothing left to do').toBe(true);
    for (const p of STORED_V1) expect(again[p].current, `${p}: counted as current now`).toBeGreaterThanOrEqual(counts[p].resealed);
    expect(await rows.raw(), 'a value already current is not rewritten').toEqual(after);
    const gm = await import('../../src/lib/server/grootman');
    expect((await gm.mySharedGoals(rows.me)).find((s) => s.shareId === rows.shareId), 'the app still reads it').toMatchObject({ title: 'SYNTH old title' });
  });

  it('with a second key made active, values under key 1 move to key 2 and read the same', async () => {
    const rows = await oldRows();
    await reseal.resealAll({}); // now all under key 1
    const withRing = async (active: string) => {
      vi.resetModules();
      vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},2:${SECOND_KEY}`, FIELD_ACTIVE_KEY_ID: active } }));
      return { tool: await import('../../src/lib/server/field-reseal'), c: await import('../../src/lib/server/crypto') };
    };
    try {
      const { tool, c } = await withRing('2');
      const counts = await tool.resealAll({});
      expect(counts['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1);
      for (const [name, b] of Object.entries(await rows.raw())) expect(keyIdOf(b), `${name}: under key 2`).toBe(2);
      expect(await rows.read(c)).toEqual(WORDS);
      const under2 = (await rows.raw()).ticket;
      expect(() => crypto.open('crisis.ticket.content', rows.ticket, under2), 'the old ring (key 1 only) cannot open it: it really moved').toThrow('field could not be opened');
      expect(Object.values(await tool.resealAll({ check: true })).every((x) => x.stale === x.kept), 'nothing left under key 1 but expert questions, which the database never lets change').toBe(true);
    } finally {
      // every row back under key 1, so the rest of the suite (which knows only key 1) reads them
      await (await withRing('1')).tool.resealAll({});
      vi.doUnmock('$lib/server/private-env.js');
      vi.resetModules();
    }
    expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
  });

  it('a value changed between the read and the write is left as the writer left it, and counted', async () => {
    const rows = await oldRows();
    let fresh: Buffer | null = null;
    const counts = await reseal.resealAll({
      beforeWrite: async (purpose, rowRef) => {
        if (purpose !== 'crisis.ticket.content' || rowRef !== rows.ticket || fresh) return;
        fresh = crypto.seal('crisis.ticket.content', rows.ticket, 'SYNTH words written meanwhile');
        await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [rows.ticket, fresh]);
      }
    });
    expect(fresh).not.toBeNull();
    expect(counts['crisis.ticket.content'].changedMeanwhile).toBeGreaterThanOrEqual(1);
    expect((await rows.raw()).ticket, 'the newer value stands').toEqual(fresh);
    expect(crypto.open('crisis.ticket.content', rows.ticket, (await rows.raw()).ticket)).toBe('SYNTH words written meanwhile');
  });

  it('a value that cannot be opened is left untouched and counted; nothing of it, its row or its account is logged or audited', async () => {
    const log = (await import('../../src/lib/server/log')).log;
    const spies = (['info', 'warn', 'error'] as const).map((l) => vi.spyOn(log, l));
    const groot = await join(), man = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    const gm = await import('../../src/lib/server/grootman');
    const r = await gm.shareGoal(man, { title: 'SYNTH unreadable test', step: 'x', daysShowedUp: 1, consented: true });
    if (!r.ok) throw new Error('share failed');
    const junk = randomBytes(60);
    await op.query(`UPDATE operational.goal_shares SET tweak_enc = $2 WHERE id = $1`, [r.shareId, junk]);
    try {
      const before = Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'field.reseal'`)).rows[0].count);
      const counts = await reseal.resealAll({});
      expect(counts['grootman.goal.tweak'].unreadable).toBeGreaterThanOrEqual(1);
      expect((await op.query(`SELECT tweak_enc FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0].tweak_enc, 'untouched').toEqual(junk);
      const entries = (await au.query(`SELECT actor, meta FROM audit.log WHERE event_type = 'field.reseal' ORDER BY id DESC LIMIT 1`)).rows;
      expect(Number((await au.query(`SELECT count(*) FROM audit.log WHERE event_type = 'field.reseal'`)).rows[0].count), 'one entry per run').toBe(before + 1);
      expect(entries[0].actor).toBe('system');
      const text = JSON.stringify(entries[0].meta);
      expect(text, 'counts only').toMatch(/^\{"counts":\{/);
      for (const v of [r.shareId, man, groot, junk.toString('hex'), junk.toString('base64')]) expect(text).not.toContain(v);
      expect(Object.values(entries[0].meta.counts).every((c) => Object.values(c as object).every((n) => typeof n === 'number')), 'numbers only').toBe(true);
      const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
      for (const v of [r.shareId, man, groot, junk.toString('hex'), junk.toString('base64')]) expect(logged).not.toContain(v);
    } finally {
      spies.forEach((s) => s.mockRestore());
      await op.query(`DELETE FROM operational.goal_shares WHERE id = $1`, [r.shareId]);
    }
  });

  it('the newer columns (a backed plan, the fund, notes to the team, staff phones) are re-sealed to their own rows', async () => {
    const me = await join(), other = await join(), hash = randomBytes(32);
    const one = async (sql: string, v: unknown[]) => (await op.query(sql, v)).rows[0];
    const plan = (await one(`INSERT INTO operational.plan_backers (owner_id, backer_id, plan_ref, title_enc, step_enc, tweak_enc, days_showed_up, wording_version) VALUES ($1, $2, $3, $4, $5, $6, 1, 'synthetic') RETURNING id`, [me, other, randomUUID(), v1('t'), v1('s'), v1('w')])).id;
    const fund = (await one(`INSERT INTO operational.fund_requests (asker_id, what, note_enc, outcome, answer_enc, decided_at) VALUES ($1, 'ticket', $2, 'declined', $3, now()) RETURNING id`, [me, v1('n'), v1('a')])).id;
    const note = (await one(`INSERT INTO operational.contact_notes (account_id, client_ref, topic, body_enc, answer_enc, answered_at) VALUES ($1, $2, 'idea', $3, $4, now()) RETURNING id`, [me, randomUUID(), v1('b'), v1('r')])).id;
    await op.query(`INSERT INTO operational.staff_alert_devices (account_id, endpoint_hash, sub_enc, label) VALUES ($1, $2, $3, 'Computer')`, [me, hash, v1('{}')]);
    await op.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, $2)`, [me, v1('synthetic-phone')]);
    const counts = await reseal.resealAll({});
    const p = await one(`SELECT * FROM operational.plan_backers WHERE id = $1`, [plan]), f = await one(`SELECT * FROM operational.fund_requests WHERE id = $1`, [fund]), n = await one(`SELECT * FROM operational.contact_notes WHERE id = $1`, [note]);
    const d = await one(`SELECT sub_enc FROM operational.staff_alert_devices WHERE account_id = $1`, [me]), ph = await one(`SELECT phone_enc FROM operational.staff_alert_phones WHERE account_id = $1`, [me]);
    for (const [purpose, ref, blob, words] of [
      ['plan.backer.title', plan, p.title_enc, 't'], ['plan.backer.step', plan, p.step_enc, 's'], ['plan.backer.tweak', plan, p.tweak_enc, 'w'],
      ['fund.request.note', fund, f.note_enc, 'n'], ['fund.request.answer', fund, f.answer_enc, 'a'], ['contact.note.body', note, n.body_enc, 'b'], ['contact.note.answer', note, n.answer_enc, 'r'],
      ['staff.alert.device', hash.toString('hex'), d.sub_enc, '{}'], ['staff.alert.phone', me, ph.phone_enc, 'synthetic-phone']
    ] as const) {
      expect(counts[purpose].resealed, purpose).toBeGreaterThanOrEqual(1);
      expect(crypto.isCurrent(purpose, ref, blob), purpose).toBe(true);
      expect(crypto.open(purpose, ref, blob)).toBe(words);
    }
  });

  it('an expert question under an old key: the database refuses any change to it, so it is counted as kept, never written, and the run does not fail', async () => {
    const id2 = randomUUID();
    await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', $4)`, [id2, randomUUID(), randomUUID(), crypto.seal('expert.question.content', id2, 'SYNTH question')]);
    const raw = async () => (await cl.query(`SELECT question_enc FROM clinical.expert_questions WHERE id = $1`, [id2])).rows[0].question_enc as Buffer;
    const before = await raw();
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},2:${SECOND_KEY}`, FIELD_ACTIVE_KEY_ID: '2' } }));
    try {
      const { COLUMNS, resealAll } = await import('../../src/lib/server/field-reseal');
      expect(COLUMNS.filter((c) => c.neverChanges).map((c) => c.purpose)).toEqual(['expert.question.content', 'expert.answer.content']);
      const counts = await resealAll({});
      expect(counts['expert.question.content']).toMatchObject({ resealed: 0, changedMeanwhile: 0 });
      expect(counts['expert.question.content'].kept).toBeGreaterThanOrEqual(1);
      expect(await raw()).toEqual(before);
    } finally {
      vi.resetModules();
      vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},2:${SECOND_KEY}`, FIELD_ACTIVE_KEY_ID: '1' } }));
      await (await import('../../src/lib/server/field-reseal')).resealAll({});
      vi.doUnmock('$lib/server/private-env.js');
      vi.resetModules();
      await cl.query(`DELETE FROM clinical.expert_questions WHERE id = $1`, [id2]);
    }
  });

  it('a care message under an older key is re-sealed; a v1 one (which no reader accepts) is counted unreadable, never opened', async () => {
    const triage = await import('../../src/lib/server/triage');
    const t = await triage.raiseTicket({ raisedBy: null, source: 'manual', text: 'SYNTH care test' });
    const good = randomUUID(), bad = randomUUID();
    await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $3, 'member', $4, $5), ($2, $3, 'member', $4, $6)`,
      [good, bad, t.ticketId, randomUUID(), crypto.seal('care.message.content', good, 'SYNTH care words'), v1('SYNTH v1 care words')]);
    try {
      const counts = await reseal.resealAll({});
      expect(counts['care.message.content'].unreadable).toBeGreaterThanOrEqual(1);
      const rows = (await cl.query(`SELECT id, body_enc FROM clinical.care_messages WHERE id = ANY($1)`, [[good, bad]])).rows;
      const byId = Object.fromEntries(rows.map((x) => [x.id, x.body_enc as Buffer]));
      expect(crypto.open('care.message.content', good, byId[good])).toBe('SYNTH care words');
      expect(keyIdOf(byId[bad]), 'the v1 value is left as it was').toBeNull();
    } finally {
      await cl.query(`DELETE FROM clinical.care_messages WHERE id = ANY($1)`, [[good, bad]]);
    }
  });

  it('the command-line tool: a check prints numbers only and exits 2 while anything is left, 0 once nothing is', async () => {
    const { execFile } = await import('node:child_process');
    const run = (...a: string[]) => new Promise<{ code: number; out: string }>((done) =>
      execFile('node', ['tools/rekey-fields.mjs', ...a], { env: process.env, timeout: 60_000 }, (err, stdout, stderr) => done({ code: err ? Number((err as { code?: number }).code) : 0, out: stdout + stderr })));
    const rows = await oldRows();
    const checked = await run('--check');
    expect(checked.code, 'old rows are left').toBe(2);
    expect(checked.out).toContain('check only: nothing was written');
    for (const v of [rows.me, rows.ticket, rows.shareId, ...Object.values(WORDS)]) expect(checked.out, 'never a value or an id').not.toContain(v);
    expect(keyIdOf((await rows.raw()).ticket), 'still v1').toBeNull();
    const ran = await run('--batch', '3');
    expect(ran.out).toContain('run: one audit entry written');
    expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
    // other suites leave values damaged on purpose (unreadable, never changed by the tool): the exit is 0 only when the
    // database holds nothing stale and nothing unreadable, and 2 otherwise
    const left = Object.values(await reseal.resealAll({ check: true })).reduce((n, c) => n + c.stale + c.unreadable, 0);
    const after = await run('--check');
    expect(after.code, `exit 0 only when nothing is left (left: ${left})`).toBe(left === 0 ? 0 : 2);
    expect(after.out).toContain(left === 0 ? 'nothing left' : 'something is left');
    expect((await run('--batch', '0')).code, 'a bad batch size is refused').toBe(1);
    expect((await run('--checks')).code, 'an unknown argument is refused').toBe(1);
  }, 120_000);
});
