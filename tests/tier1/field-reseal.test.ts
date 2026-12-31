import { describe, it, expect, beforeAll, vi } from 'vitest';
import pg from 'pg';
import { createHash, randomBytes, randomUUID } from 'node:crypto';

/**
 * Key rotation, part B: the re-seal tool. Part A moved every writer to the bound MCS2 format, but rows written before it
 * are still v1 (no key id, not bound to their row), and rows sealed under an older key stay under it. The tool reads each
 * stored field, and every value that is not already MCS2 under the active key is opened and sealed anew, bound to its own
 * column and row, under the active key. Each write is a compare-and-swap (a value changed since it was read is left as the
 * writer left it, and counted). A value that cannot be opened is left untouched and counted, and its content, row and
 * account are never logged or written to the audit log. Counting opens every value too, so it is recorded like a run.
 * Tier 1: real database, synthetic people and text. The tool runs over the whole database, so every assertion here is
 * about this test's own rows, or about totals that only go one way.
 */
import { onlyOnTestDb } from '../helpers/test-db';

const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER && process.env.PG_URL_MONITOR && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 field-reseal SKIPPED: database not configured. Not closable on a skip.');

const MCS2 = Buffer.from('MCS2', 'latin1');
const keyIdOf = (b: Buffer) => (b.subarray(0, 4).equals(MCS2) ? b[4] : null);
const SECOND_KEY = '5e'.repeat(32); // synthetic

/** These tests re-seal the WHOLE database, once under a key that is public in this file. Only ever a test database on this machine. */
onlyOnTestDb(HAVE_DB, 'field-reseal');
const why = { reason: 'synthetic test', by: 'test' };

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

  const lastAudit = async () => Number((await au.query(`SELECT coalesce(max(id), 0) AS id FROM audit.log`)).rows[0].id);
  const auditSince = async (id: number) => (await au.query(`SELECT actor, event_type, meta FROM audit.log WHERE id > $1 AND event_type LIKE 'field.reseal%' ORDER BY id`, [id])).rows;
  /** the same modules with other settings */
  const withSettings = async (more: Record<string, string | undefined>) => {
    vi.resetModules();
    vi.doMock('$lib/server/private-env.js', () => ({ env: { ...process.env, ...more } }));
    return { tool: await import('../../src/lib/server/field-reseal'), c: await import('../../src/lib/server/crypto') };
  };
  const ring = (active: string) => ({ FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},2:${SECOND_KEY}`, FIELD_ACTIVE_KEY_ID: active });
  const settingsBack = () => { vi.doUnmock('$lib/server/private-env.js'); vi.resetModules(); };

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

  it('counting is what it does unless told to write: every value as it was', async () => {
    const rows = await oldRows();
    const before = await rows.raw();
    const last = await lastAudit();
    const counts = await reseal.resealAll(why);
    for (const p of STORED_V1) expect(counts[p].stale, `${p}: at least this test's old row is counted`).toBeGreaterThanOrEqual(1);
    expect(Object.values(counts).every((c) => c.resealed === 0), 'a check writes nothing').toBe(true);
    expect(await rows.raw(), 'every value as it was').toEqual(before);
    const wrote = await auditSince(last);
    expect(wrote.map((e) => [e.event_type, e.meta.mode]), 'it opened every value, so it is on record').toEqual([['field.reseal_started', 'count'], ['field.reseal', 'count']]);
    expect(wrote[0].meta).toEqual({ mode: 'count', ...why });
    expect((await au.query(`SELECT count(*)::int AS n FROM audit.log WHERE id > $1 AND event_type LIKE '%.decrypt'`, [last])).rows[0].n, 'and as one run: no staff member is said to have read anything').toBe(0);
  });

  it('this server still writes the old form: a run that would write is refused before it reads; a count is not', async () => {
    const rows = await oldRows(), { tool } = await withSettings({ FIELD_WRITE_FORMAT: undefined }), last = await lastAudit();
    try {
      await expect(tool.resealAll({ ...why, apply: true })).rejects.toMatchObject({ code: 'OLD_FORMAT_WRITER' });
      expect(await auditSince(last), 'nothing was read').toEqual([]);
      const seen: string[] = [], ticket = await rows.raw();
      await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [rows.ticket, Buffer.concat([ticket.ticket.subarray(0, 40), randomBytes(5)])]);
      const bytes = (await rows.raw()).ticket;
      expect((await tool.resealAll({ ...why, onUnreadable: (p, sha) => { seen.push(`${p} ${sha}`); } }))['auth.totp_secret'].stale).toBeGreaterThanOrEqual(1);
      expect(seen, 'each value that did not open: its column and the SHA-256 of what is stored').toContain(`crisis.ticket.content ${createHash('sha256').update(bytes).digest('hex')}`);
      await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [rows.ticket, ticket.ticket]);
    } finally { settingsBack(); }
  }, 60_000);

  it('the key check opens at most five staff values of each kind and key, and leaves out exactly those recorded as lost', async () => {
    const me: string[] = []; for (let i = 0; i < 7; i++) me.push(await join('expert'));
    const c = await withSettings({ ...ring('1'), FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},3:${'3c'.repeat(32)}` });
    const under3 = () => Buffer.concat([MCS2, Buffer.from([3]), randomBytes(60)]), values = me.map(under3);
    const spy = vi.spyOn(c.c, 'wouldOpen');
    try {
      for (const [i, id] of me.entries()) await op.query(`UPDATE operational.accounts SET mfa_totp_enc = $2 WHERE id = $1`, [id, values[i]]);
      expect((await c.tool.keyProblems()).wrong).toContain(3);
      expect(spy.mock.calls.filter(([p, , v]) => p === 'auth.totp_secret' && (v as Buffer)[4] === 3 && (v as Buffer).subarray(0, 4).equals(MCS2)).length).toBe(5);
      const lost = values.map((v) => ({ purpose: 'auth.totp_secret' as const, sha256: createHash('sha256').update(v).digest('hex') }));
      expect((await c.tool.keyProblems(lost)).wrong, 'all seven recorded').not.toContain(3);
      expect((await c.tool.keyProblems(lost.slice(1))).wrong, 'one is not').toContain(3);
    } finally { spy.mockRestore(); settingsBack(); await op.query(`UPDATE operational.accounts SET mfa_totp_enc = NULL WHERE id = ANY($1::uuid[])`, [me]); }
  }, 60_000);

  it('a run re-seals every old value, bound to its own column and row; every reader reads the same words; a second run re-seals nothing', async () => {
    const rows = await oldRows();
    const counts = await reseal.resealAll({ ...why, apply: true, batchSize: 2 }); // pages of two: every page is read, none twice
    for (const p of STORED_V1) expect(counts[p].resealed, p).toBeGreaterThanOrEqual(1);
    const after = await rows.raw();
    for (const [name, b] of Object.entries(after)) expect(keyIdOf(b), `${name}: MCS2 under the active key`).toBe(1);
    expect(await rows.read(crypto)).toEqual(WORDS);
    expect(() => crypto.open('crisis.ticket.content', randomUUID(), after.ticket), 'bound: another row cannot open it').toThrow('field could not be opened');
    expect(after.mood.length, 'an old unpadded mood is padded to the one width as it is re-sealed (L303)').toBe((await import('../../src/lib/server/mood-cipher')).sealMood(randomUUID(), 'okay').length);
    const again = await reseal.resealAll({ ...why, apply: true });
    expect(Object.values(again).every((c) => c.resealed === 0 && c.stale === 0), 'nothing left to do').toBe(true);
    for (const p of STORED_V1) expect(again[p].current, `${p}: counted as current now`).toBeGreaterThanOrEqual(counts[p].resealed);
    expect(await rows.raw(), 'a value already current is not rewritten').toEqual(after);
    const gm = await import('../../src/lib/server/grootman');
    expect((await gm.mySharedGoals(rows.me)).find((s) => s.shareId === rows.shareId), 'the app still reads it').toMatchObject({ title: 'SYNTH old title' });
  });

  it('with a second key made active, values under key 1 move to key 2 and read the same', async () => {
    const rows = await oldRows();
    await reseal.resealAll({ ...why, apply: true }); // now all under key 1
    // a care message is a man's words too: it has only ever been written in the new form, so its older key is key 1
    const { ticketId } = await (await import('../../src/lib/server/triage')).raiseTicket({ raisedBy: null, source: 'manual', text: 'SYNTH care test' }), care = randomUUID();
    await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $2, 'member', $3, $4)`, [care, ticketId, randomUUID(), crypto.seal('care.message.content', care, 'SYNTH care words')]);
    const careRow = async () => (await cl.query(`SELECT body_enc FROM clinical.care_messages WHERE id = $1`, [care])).rows[0].body_enc as Buffer;
    try {
      const { tool, c } = await withSettings(ring('2'));
      expect((await tool.keyProblems()).missing, 'both keys are held').toEqual([]);
      const counts = await tool.resealAll({ ...why, apply: true });
      expect(counts['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1);
      for (const [name, b] of Object.entries(await rows.raw())) expect(keyIdOf(b), `${name}: under key 2`).toBe(2);
      expect(await rows.read(c)).toEqual(WORDS);
      expect([keyIdOf(await careRow()), c.open('care.message.content', care, await careRow())]).toEqual([2, 'SYNTH care words']);
      const under2 = (await rows.raw()).ticket;
      settingsBack();
      expect((await (await import('../../src/lib/server/field-reseal')).keyProblems()).missing, 'a server without key 2 knows it: nobody could read these words').toEqual([2]);
      // key 2 is there, but it is the wrong one: the id alone would look right
      expect(await (await withSettings({ ...ring('1'), FIELD_KEYS: `1:${process.env.CLINICAL_FIELD_KEY},2:${'7a'.repeat(32)}` })).tool.keyProblems()).toMatchObject({ missing: [], wrong: expect.arrayContaining([2]), oldFormat: false });
      expect((await (await withSettings(ring('1'))).tool.keyProblems()).wrong, 'the right one: nothing to say about it').not.toContain(2);
      settingsBack();
      expect(() => crypto.open('crisis.ticket.content', rows.ticket, under2), 'the old ring (key 1 only) cannot open it: it really moved').toThrow('field could not be opened');
      expect(Object.values(await tool.resealAll(why)).every((x) => x.stale === x.kept), 'nothing left under key 1 but expert questions, which the database never lets change').toBe(true);
    } finally {
      // every row back under key 1, so the rest of the suite (which knows only key 1) reads them
      await (await withSettings(ring('1'))).tool.resealAll({ ...why, apply: true });
      settingsBack();
      await cl.query(`DELETE FROM clinical.care_messages WHERE id = $1`, [care]);
    }
    expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
  }, 120_000);

  it('a value changed between the read and the write is left as the writer left it, and counted', async () => {
    const rows = await oldRows();
    let fresh: Buffer | null = null;
    const counts = await reseal.resealAll({
      ...why, apply: true, beforeWrite: async (purpose, rowRef) => {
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
    const spies = (['log', 'info', 'warn', 'error'] as const).map((l) => vi.spyOn(console, l).mockImplementation(() => {})); // where log.ts really writes
    const groot = await join(), man = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    const gm = await import('../../src/lib/server/grootman');
    const r = await gm.shareGoal(man, { title: 'SYNTH unreadable test', step: 'x', daysShowedUp: 1, consented: true });
    if (!r.ok) throw new Error('share failed');
    const junk = randomBytes(60);
    await op.query(`UPDATE operational.goal_shares SET tweak_enc = $2 WHERE id = $1`, [r.shareId, junk]);
    // opens, but would not fit the one width of a mood
    const wide = v1('seventeen letters'), mood = (await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app') RETURNING id`, [man, wide])).rows[0].id as string;
    try {
      const last = await lastAudit();
      const counts = await reseal.resealAll({ ...why, apply: true });
      expect(counts['grootman.goal.tweak'].unreadable).toBeGreaterThanOrEqual(1);
      expect((await op.query(`SELECT tweak_enc FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0].tweak_enc, 'untouched').toEqual(junk);
      expect(counts['clinical.checkin.mood'].unreadable).toBeGreaterThanOrEqual(1);
      expect((await cl.query(`SELECT mood_enc FROM clinical.checkins WHERE id = $1`, [mood])).rows[0].mood_enc, 'untouched').toEqual(wide);
      const entries = await auditSince(last);
      expect(entries.map((e) => [e.actor, e.event_type, e.meta.mode])).toEqual([['system', 'field.reseal_started', 'apply'], ['system', 'field.reseal', 'apply']]);
      expect(Object.keys(entries[1].meta).sort()).toEqual(['counts', 'mode']);
      const text = JSON.stringify(entries);
      for (const v of [r.shareId, man, groot, mood, junk.toString('hex'), junk.toString('base64')]) expect(text).not.toContain(v);
      expect(Object.values(entries[1].meta.counts).every((c) => Object.values(c as object).every((n) => typeof n === 'number')), 'numbers only').toBe(true);
      const logged = JSON.stringify(spies.flatMap((s) => s.mock.calls));
      for (const v of [r.shareId, man, groot, junk.toString('hex'), junk.toString('base64')]) expect(logged).not.toContain(v);
    } finally {
      spies.forEach((s) => s.mockRestore());
      await op.query(`DELETE FROM operational.goal_shares WHERE id = $1`, [r.shareId]);
      await cl.query(`DELETE FROM clinical.checkins WHERE id = $1`, [mood]);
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
    const counts = await reseal.resealAll({ ...why, apply: true });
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

  it('a value that does not open is counted as damaged only when it names a key this server holds', async () => {
    const who = await join();
    await op.query(`INSERT INTO operational.expert_profiles (account_id, profession, years_band, languages) VALUES ($1, 'GP', '6–10', ARRAY['English']) ON CONFLICT DO NOTHING`, [who]);
    const count = async (v: Buffer | null) => {
      await op.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [who, v]);
      const c = (await reseal.resealAll({ ...why, apply: false } as typeof why))['expert.registration'];
      return [c.unreadable, c.damaged];
    };
    const head = (magic: string, key: number, length: number) => Buffer.concat([Buffer.from(magic), Buffer.from([key]), randomBytes(length - 5)]);
    const [u, d] = await count(null);
    for (const [what, v, damaged] of [['the shortest a value can be', head('MCS2', 1, 33), 1], ['longer', head('MCS2', 1, 80), 1], ['too short to be one', head('MCS2', 1, 32), 0], ['a key that is not here', head('MCS2', 99, 80), 0], ['not in this format', head('XXXX', 1, 80), 0]] as const)
      expect(await count(v), what).toEqual([u + 1, d + damaged]);
    // the same value, recorded as lost by a person: counted apart, and its fingerprint is not listed again
    const v = head('MCS2', 1, 80), seen: string[] = [], sha = createHash('sha256').update(v).digest('hex'); await count(v);
    const run = async (accepted: { purpose: 'expert.registration' | 'auth.totp_secret'; sha256: string }[]) => { seen.length = 0; const c = (await reseal.resealAll({ ...why, accepted, onUnreadable: (_p: string, s: string) => void seen.push(s) }))['expert.registration']; return [c.unreadable - u, c.lostForGood, seen.includes(sha)]; };
    expect(await run([{ purpose: 'expert.registration', sha256: sha.toUpperCase() }])).toEqual([0, 1, false]);
    expect(await run([{ purpose: 'auth.totp_secret', sha256: sha }]), 'recorded for another column').toEqual([1, 0, true]);
    await count(null);
  });

  it('the list of lost values is typed by hand: a wrong entry is left out and counted, never thrown', () => {
    const good = { purpose: 'auth.totp_secret', sha256: 'A'.repeat(64), ledger: 'L1', by: 'synthetic', on: '2026-12-27' };
    expect(reseal.lostValues([])).toEqual({ values: [], bad: 0 });
    expect(reseal.lostValues([good, null, 'x', {}, { ...good, purpose: 'nope' }, { ...good, sha256: 'ab' }, { ...good, ledger: ' ' }, { ...good, by: undefined }, { ...good, on: '27 Dec' }])).toEqual({ values: [good], bad: 8 });
  });

  it('an expert question under an old key: the database refuses any change to it, so it is counted as kept, never written, and the run does not fail', async () => {
    const id2 = randomUUID();
    await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', $4)`, [id2, randomUUID(), randomUUID(), crypto.seal('expert.question.content', id2, 'SYNTH question')]);
    const raw = async () => (await cl.query(`SELECT question_enc FROM clinical.expert_questions WHERE id = $1`, [id2])).rows[0].question_enc as Buffer;
    const before = await raw();
    try {
      const { COLUMNS, resealAll } = (await withSettings(ring('2'))).tool;
      expect(COLUMNS.filter((c) => c.neverChanges).map((c) => c.purpose)).toEqual(['expert.question.content', 'expert.answer.content']);
      const counts = await resealAll({ ...why, apply: true });
      expect(counts['expert.question.content']).toMatchObject({ resealed: 0, changedMeanwhile: 0 });
      expect(counts['expert.question.content'].kept).toBeGreaterThanOrEqual(1);
      expect(await raw()).toEqual(before);
    } finally {
      await (await withSettings(ring('1'))).tool.resealAll({ ...why, apply: true });
      settingsBack();
      await cl.query(`DELETE FROM clinical.expert_questions WHERE id = $1`, [id2]);
    }
  }, 120_000);

  it('a care message already current is left alone; a v1 one (which no reader accepts) is counted unreadable, never opened', async () => {
    const triage = await import('../../src/lib/server/triage');
    const t = await triage.raiseTicket({ raisedBy: null, source: 'manual', text: 'SYNTH care test' });
    const good = randomUUID(), bad = randomUUID();
    await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $3, 'member', $4, $5), ($2, $3, 'member', $4, $6)`,
      [good, bad, t.ticketId, randomUUID(), crypto.seal('care.message.content', good, 'SYNTH care words'), v1('SYNTH v1 care words')]);
    try {
      const counts = await reseal.resealAll({ ...why, apply: true });
      expect(counts['care.message.content'].unreadable).toBeGreaterThanOrEqual(1);
      const rows = (await cl.query(`SELECT id, body_enc FROM clinical.care_messages WHERE id = ANY($1)`, [[good, bad]])).rows;
      const byId = Object.fromEntries(rows.map((x) => [x.id, x.body_enc as Buffer]));
      expect(crypto.open('care.message.content', good, byId[good])).toBe('SYNTH care words');
      expect(keyIdOf(byId[bad]), 'the v1 value is left as it was').toBeNull();
    } finally {
      await cl.query(`DELETE FROM clinical.care_messages WHERE id = ANY($1)`, [[good, bad]]);
    }
  });

  it('no reason, nobody named, or no audit store: refused before anything is read; two at once: the second is refused', async () => {
    const last = await lastAudit();
    for (const o of [{ reason: '', by: 'x' }, { reason: '  ', by: 'x' }, { reason: 'x', by: '' }]) await expect(reseal.resealAll(o)).rejects.toMatchObject({ code: 'REASON_REQUIRED' });
    await expect(reseal.resealAll({} as never)).rejects.toMatchObject({ code: 'REASON_REQUIRED' });
    expect(await auditSince(last)).toEqual([]);
    await oldRows();
    let second: unknown;
    await reseal.resealAll({ ...why, apply: true, beforeWrite: async () => { second ??= await reseal.resealAll(why).catch((e) => e); } });
    expect(second).toMatchObject({ code: 'ALREADY_RUNNING' });
    for (let i = 0; i < 5; i++) await expect(reseal.resealAll(why), 'the lock is gone the moment a run ends').resolves.toBeTruthy();
    const { tool } = await withSettings({ PG_URL_AUDIT: 'postgres://nobody:wrong@localhost:1/none' });
    const rows = await oldRows();
    try { await expect(tool.resealAll({ ...why, apply: true })).rejects.toThrow(); } finally { settingsBack(); }
    expect(keyIdOf((await rows.raw()).ticket), 'nothing written').toBeNull();
  }, 60_000);

  describe('in a security lockdown nothing is opened (operator, 27 Dec: this tool may pass the reading limit, and nothing more)', () => {
    let owner: pg.Pool;
    const lockdown = () => owner.query(`INSERT INTO operational.lockdowns (trigger, started_by, reason) VALUES ('admin', gen_random_uuid(), 'synthetic')`);
    const end = async () => {
      await owner.query(`INSERT INTO operational.lockdown_unlocks (lockdown_id, admin_id, reason) SELECT l.id, gen_random_uuid(), 'test cleanup (synthetic)' FROM operational.lockdowns l, generate_series(1, 2) WHERE l.ended_at IS NULL`);
      await owner.query(`UPDATE operational.lockdowns SET ended_at = now() WHERE ended_at IS NULL`);
    };
    beforeAll(() => { owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER }); return async () => { await end(); await owner.end(); }; });

    it('one is on: neither a count nor a run starts, and no start is recorded', async () => {
      const rows = await oldRows(), before = await rows.raw(), last = await lastAudit();
      await lockdown();
      try { for (const apply of [false, true]) await expect(reseal.resealAll({ ...why, apply })).rejects.toMatchObject({ code: 'LOCKDOWN' }); } finally { await end(); }
      expect(await auditSince(last)).toEqual([]);
      expect(await rows.raw()).toEqual(before);
      await expect(reseal.resealAll(why), 'it is over, and the refused run left no lock').resolves.toBeTruthy();
    });

    it('one begins during a run: it stops before the next page of values, and says how far it came', async () => {
      await oldRows(); const rows = await oldRows();
      const last = await lastAudit(); let writes = 0;
      try {
        const e = await reseal.resealAll({ ...why, apply: true, batchSize: 1, beforeWrite: async () => { if (!writes++) await lockdown(); } }).catch((x) => x);
        expect(e).toMatchObject({ code: 'LOCKDOWN', counts: expect.anything() });
        expect(writes, 'the page it had already read, and no more').toBe(1);
      } finally { await end(); }
      expect((await auditSince(last)).map((r) => r.event_type)).toEqual(['field.reseal_started', 'field.reseal_stopped']);
      await reseal.resealAll({ ...why, apply: true });
      expect(keyIdOf((await rows.raw()).ticket), 'run again after it: finished').toBe(1);
    }, 60_000);

    it('it can not tell whether one is on: nothing is opened', async () => {
      const last = await lastAudit();
      const { getPool } = await import('../../src/lib/server/db');
      vi.doMock('../../src/lib/server/db', () => ({ getPool: (s: never) => { const p = getPool(s); return new Proxy(p, { get: (t, k) => (k === 'query' ? (sql: string, a?: never) => (/lockdowns/.test(sql) ? Promise.reject(new Error('synthetic outage')) : t.query(sql, a)) : k === 'connect' ? () => t.connect() : Reflect.get(t, k)) }); } }));
      try { await expect((await withSettings({})).tool.resealAll(why)).rejects.toThrow('synthetic outage'); } finally { vi.doUnmock('../../src/lib/server/db'); settingsBack(); }
      expect(await auditSince(last)).toEqual([]);
    });
  });

  it('a run lifts nobody else: staff are held at the same limit straight after it, and no page, job or route can start one', async () => {
    const guard = await import('../../src/lib/server/decrypt-guard');
    const limit = (await import('../../config/monitor.v0.json')).default.detectors.decrypt_volume.hardCeilingPerActor;
    const staff = { accountId: await join('expert'), role: 'moderator' };
    guard._setOverallCeilingForTests(Number.MAX_SAFE_INTEGER); // everybody's reads together are another rule
    const held = async () => { for (let n = 0; n <= limit; n++) { const d = await guard.beforeDecrypt(staff as never, { kind: 'registration', subject: randomUUID(), reason: 'synthetic' } as never); if (!d.ok) return [n, d.held]; } return 'never held'; };
    await reseal.resealAll(why);
    const [n, isHeld] = await held().finally(() => guard._setOverallCeilingForTests(null)) as [number, boolean];
    expect([n <= limit, isHeld]).toEqual([true, true]);
    const fs = await import('node:fs');
    const files = fs.readdirSync('src', { recursive: true, encoding: 'utf8' }).filter((f) => /\.(ts|js|svelte)$/.test(f)).map((f) => 'src/' + f);
    expect(files.filter((f) => /resealAll/.test(fs.readFileSync(f, 'utf8')))).toEqual(['src/lib/server/field-reseal.ts']);
    expect(files.filter((f) => /import\s[^;]*field-reseal/.test(fs.readFileSync(f, 'utf8'))), 'the server takes only the key check from it').toEqual(['src/lib/server/key-watch.ts']);
  }, 60_000);

  it('it fails part way: the audit log and the caller are told how far it came', async () => {
    const rows = await oldRows(), last = await lastAudit();
    const run = reseal.resealAll({ ...why, apply: true, beforeWrite: async (purpose) => { if (purpose === 'clinical.checkin.mood') throw Object.assign(new Error('quotes a value: heavy'), { code: '57P01' }); } });
    const e = await run.then(() => null, (x) => x as { message: string; code: string; counts: Record<string, { resealed: number }> });
    expect([e?.code, e?.message]).toEqual(['57P01', '57P01']);
    expect(e?.counts['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1);
    const wrote = await auditSince(last);
    expect(wrote.map((x) => x.event_type)).toEqual(['field.reseal_started', 'field.reseal_stopped']);
    expect(wrote[1].meta.counts['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1);
    expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
  });

  it('the work is done but its last audit line fails: the caller hears that it finished, with the counts, never that nothing changed', async () => {
    const rows = await oldRows();
    const { getPool } = await import('../../src/lib/server/db'), pool = getPool('audit'), real = pool.query.bind(pool) as (...a: unknown[]) => Promise<unknown>;
    const spy = vi.spyOn(pool, 'query').mockImplementation(((q: string, v: unknown[]) => (v?.[0] === 'field.reseal' ? Promise.reject(Object.assign(new Error('down'), { code: '57P01' })) : real(q, v))) as never);
    try {
      const e = await (await import('../../src/lib/server/field-reseal')).resealAll({ ...why, apply: true }).then(() => null, (x) => x as { code: string; finished: boolean; counts: Record<string, { resealed: number }> });
      expect([e?.code, e?.finished]).toEqual(['57P01', true]);
      expect(e?.counts['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1);
    } finally { spy.mockRestore(); }
    expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
  }, 60_000);

  it('crisis path during a run: older requests are claimed and read, a new one is raised, and a run after it reads the same', async () => {
    const triage = await import('../../src/lib/server/triage'), man = await join(), expert = await join('expert');
    await op.query(`UPDATE operational.accounts SET expert_status = 'verified' WHERE id = $1`, [expert]);
    const old = [] as string[];
    for (const n of [1, 2]) old.push((await triage.raiseTicket({ raisedBy: await join(), source: 'help', hint: 'not_safe', text: `SYNTH waiting ${n}` })).ticketId);
    for (const [i, t] of old.entries()) await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [t, v1(`SYNTH waiting ${i + 1}`)]);
    const { actions } = await import('../../src/routes/expert/+page.server');
    const view = async (id: string) => { const f = new FormData(); f.set('ticketId', id); f.set('why', 'synthetic'); return ((await (actions.view as unknown as (e: unknown) => Promise<{ content: string }>)({ locals: { session: { id: 's', accountId: expert, handle: 'e', role: 'expert', expertStatus: 'verified', mfaEnrolled: true } }, request: new Request('http://x/expert', { method: 'POST', body: f }) })).content); };
    let raised = '';
    const during: unknown[] = [], last = await lastAudit();
    try {
      await reseal.resealAll({ ...why, apply: true, beforeWrite: async (purpose, ref) => {
        if (purpose !== 'crisis.ticket.content' || !old.includes(ref) || raised) return;
        for (const t of old) during.push(await triage.claimTicket(t, expert), await view(t)); // the one being moved now, and one still old or already moved
        raised = (await triage.raiseTicket({ raisedBy: man, source: 'help', hint: 'not_safe', text: 'SYNTH new' })).ticketId;
      } });
      expect(during).toEqual([true, 'SYNTH waiting 1', true, 'SYNTH waiting 2']);
      expect(await triage.claimTicket(raised, expert)).toBe(true);
      expect([await view(old[0]), await view(old[1]), await view(raised)]).toEqual(['SYNTH waiting 1', 'SYNTH waiting 2', 'SYNTH new']);
      for (const t of [...old, raised]) expect(keyIdOf((await cl.query(`SELECT content_enc AS b FROM clinical.crisis_tickets WHERE id = $1`, [t])).rows[0].b)).toBe(1);
      const reads = (await au.query(`SELECT actor FROM audit.log WHERE id > $1 AND event_type LIKE '%.decrypt' AND meta::text LIKE ANY($2)`, [last, [...old, raised].map((t) => `%${t}%`)])).rows;
      expect(reads.map((r) => r.actor), 'only his own reads are reads: a run is on record as a run').toEqual(Array(5).fill(expert));
    } finally { await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE id = ANY($1::uuid[])`, [[...old, raised].filter(Boolean)]); }
  }, 60_000);

  it('values from before L942 while the old format is switched off: the server knows it can not read them', async () => {
    await oldRows();
    try {
      const p = await (await withSettings({ ...ring('1'), ALLOW_LEGACY_FIELD_FORMAT: 'false' })).tool.keyProblems();
      expect([p.missing, p.oldFormat]).toEqual([[], true]);
      expect((await reseal.keyProblems()).oldFormat, 'switched on: it can').toBe(false);
    } finally { settingsBack(); await reseal.resealAll({ ...why, apply: true }); }
  }, 60_000);

  it('a run always raises the bulk-decryption alert, and never counts towards the lockdown', async () => {
    const { runDetectors } = await import('../../src/lib/server/monitor-core.js');
    const cfg = (await import('../../config/monitor.v0.json')).default;
    const mon = new pg.Pool({ connectionString: process.env.PG_URL_MONITOR });
    try {
      await reseal.resealAll(why);
      const tick = async (now = new Date(), c: pg.Pool | pg.PoolClient = mon) => (await runDetectors({ q: (sql: string, p?: unknown[]) => c.query(sql, p), now, cfg, only: ['decrypt_volume'] } as never)).map((a: { summary: { keyRotationRuns?: number } }) => a.summary.keyRotationRuns).filter(Boolean);
      expect((await tick()).length).toBeGreaterThanOrEqual(1);
      expect(await tick(), 'the same run is not alerted again at the next tick').toEqual([]);
      for (const apply of [false, true, false]) await reseal.resealAll({ ...why, apply });
      expect(await tick(new Date(Date.now() + 10_000)), 'three runs between two ticks are three alerts').toEqual([1, 1, 1]);
      await reseal.resealAll(why);
      expect(await tick(), 'the app\'s clock was ahead of the database\'s at the last tick: this run is still told').toEqual([1]);
      await reseal.resealAll(why);
      const one = await mon.connect(); // rolled back: an alert dated in the future must not stay behind
      try { await one.query('BEGIN'); expect(await tick(new Date(Date.now() + 3 * 86_400_000), one), 'the monitor was down for three days: it is still told').toEqual([1]); } finally { await one.query('ROLLBACK'); one.release(); }
      expect(await tick()).toEqual([1]);
      const plan = async (c: pg.Pool, sql: string) => { const k = await c.connect(); try { await k.query('BEGIN'); await k.query('SET LOCAL enable_seqscan = off'); return JSON.stringify((await k.query('EXPLAIN ' + sql)).rows); } finally { await k.query('ROLLBACK'); k.release(); } };
      expect(await plan(mon, `SELECT max((a.summary->>'keyRotationUpTo')::bigint) FROM monitor.alerts a WHERE a.detector = 'decrypt_volume' AND a.summary ? 'keyRotationUpTo'`)).toContain('alerts_key_runs');
      // the monitor's own question, as it stands in the file: by the number and not by its text ("10" comes before "9"), so the index gives the order and no run is skipped
      const runsSql = (await import('node:fs')).readFileSync('src/lib/server/monitor-core.js', 'utf8').match(/`(SELECT [^`]*'field\.reseal_started'[^`]*)`/)![1], runsPlan = await plan(mon, runsSql);
      expect(runsPlan).toContain('audit_log_reseal_runs'); expect(runsPlan).not.toContain('"Sort'); expect(runsPlan).not.toMatch(/"\s*->\s+Sort/);
      expect(await plan(au, `SELECT meta->>'noteId' AS id FROM audit.log WHERE event_type = 'contact.lost_told' AND meta->>'noteId' = ANY('{a,b}'::text[])`)).toContain('audit_log_contact_lost_told');
      expect(await plan(au, `SELECT 1 FROM audit.log WHERE actor = 'a' AND event_type = 'question.decrypt' AND meta->>'questionId' = 'q' LIMIT 1`)).toContain('audit_log_question_opened');
    } finally { await mon.end(); }
    const last = await lastAudit(); // "an alert each time" is a condition of the operator's yes
    const readOnly = new URL(process.env.PG_URL_MONITOR!); readOnly.searchParams.set('options', '-c default_transaction_read_only=on');
    for (const PG_URL_MONITOR of [undefined, 'postgres://nobody:wrong@localhost:1/none', readOnly.href]) {
      const { tool } = await withSettings({ PG_URL_MONITOR });
      try { await expect(tool.resealAll({ ...why, apply: true })).rejects.toMatchObject({ code: 'NO_MONITOR' }); } finally { settingsBack(); }
    }
    expect(await auditSince(last), 'no alert possible: it did not start').toEqual([]);
    expect((await import('node:fs')).readFileSync('src/lib/server/decrypt-guard.ts', 'utf8')).not.toContain('field.reseal');
  });

  it('a wrong key was in place for a while: what it sealed is moved to a new key, and then the right settings open both', async () => {
    const A = process.env.CLINICAL_FIELD_KEY!, B = randomBytes(32).toString('hex'), N = randomBytes(32).toString('hex'), man = randomUUID(), mcs2 = { FIELD_WRITE_FORMAT: 'mcs2' };
    const under = (one: string, active = '1') => withSettings({ ...mcs2, CLINICAL_FIELD_KEY: one, FIELD_KEYS: `1:${one},3:${N}`, FIELD_ACTIVE_KEY_ID: active });
    const put = async (one: string, words: string) => { const id = randomUUID(), { c } = await under(one); await cl.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, content_enc, status) VALUES ($1, $2, 'manual', $3, 'open')`, [id, man, c.seal('crisis.ticket.content', id, words)]); return id; };
    const stored = async (id: string) => (await cl.query('SELECT content_enc AS v FROM clinical.crisis_tickets WHERE id = $1', [id])).rows[0].v as Buffer;
    try {
      const older = await put(A, 'SYNTH before'), meanwhile = await put(B, 'SYNTH meanwhile'), was = await stored(older);
      const right = (await under(A)).c; expect([right.wouldOpen('crisis.ticket.content', older, await stored(older)), right.wouldOpen('crisis.ticket.content', meanwhile, await stored(meanwhile))]).toEqual([true, false]);
      const n = await (await under(B, '3')).tool.resealAll({ ...why, apply: true });
      expect(n['crisis.ticket.content'].resealed).toBeGreaterThanOrEqual(1); expect(await stored(older), 'the older words are left as they are').toEqual(was);
      const c = (await under(A)).c;
      expect([c.open('crisis.ticket.content', older, await stored(older)), c.open('crisis.ticket.content', meanwhile, await stored(meanwhile))]).toEqual(['SYNTH before', 'SYNTH meanwhile']);
    } finally { settingsBack(); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE raised_by = $1`, [man]); }
  });
  it('a wrong key was in place under id 2, while the server still wrote the old form before: everything ends under the key in use', async () => {
    const A = process.env.CLINICAL_FIELD_KEY!, B = randomBytes(32).toString('hex'), G = randomBytes(32).toString('hex'), N = randomBytes(32).toString('hex'), man = randomUUID();
    const w = (ring: string, active: string, format = 'mcs2') => withSettings({ CLINICAL_FIELD_KEY: A, FIELD_KEYS: ring, FIELD_ACTIVE_KEY_ID: active, FIELD_WRITE_FORMAT: format });
    const put = async (ring: string, active: string, words: string, format?: string) => { const id = randomUUID(), { c } = await w(ring, active, format); await cl.query(`INSERT INTO clinical.crisis_tickets (id, raised_by, source, content_enc, status) VALUES ($1, $2, 'manual', $3, 'open')`, [id, man, c.seal('crisis.ticket.content', id, words)]); return id; };
    const read = async (c: typeof import('../../src/lib/server/crypto'), id: string) => { const v = (await cl.query('SELECT content_enc AS v FROM clinical.crisis_tickets WHERE id = $1', [id])).rows[0].v as Buffer; return c.wouldOpen('crisis.ticket.content', id, v) ? [c.open('crisis.ticket.content', id, v), v[4]] : null; };
    try {
      const old = await put(`1:${A}`, '1', 'SYNTH old form', 'v1'), good = await put(`1:${A},2:${G}`, '2', 'SYNTH under the right 2'), bad = await put(`1:${A},2:${B}`, '2', 'SYNTH under the wrong 2');
      await (await w(`1:${A},2:${B},3:${N}`, '3')).tool.resealAll({ ...why, apply: true });
      const { c, tool } = await w(`1:${A},2:${G},3:${N}`, '2'); // step 6
      expect([await read(c, old), await read(c, good), await read(c, bad)]).toEqual([['SYNTH old form', 3], ['SYNTH under the right 2', 2], ['SYNTH under the wrong 2', 3]]);
      await tool.resealAll({ ...why, apply: true });
      expect((await Promise.all([old, good, bad].map((id) => read(c, id)))).map((x) => x![1]), 'N may go').toEqual([2, 2, 2]);
      const stillOld = await w(`1:${A}`, '1', 'v1'); await expect(stillOld.tool.resealAll({ ...why, apply: true }), 'the step the runbook names').rejects.toMatchObject({ code: 'OLD_FORMAT_WRITER' });
      const back = await w(`1:${A},2:${G}`, '1'); await back.tool.resealAll({ ...why, apply: true });
    } finally { settingsBack(); await cl.query(`UPDATE clinical.crisis_tickets SET status = 'closed' WHERE raised_by = $1`, [man]); }
  });
  it('what the counts allow, in words and as an exit code', () => {
    const c = (o: Partial<import('../../src/lib/server/field-reseal').ResealCounts>) => ({ a: { current: 5, stale: 0, resealed: 0, kept: 0, changedMeanwhile: 0, lostForGood: 0, unreadable: 0, damaged: 0 }, b: { current: 0, stale: 0, resealed: 0, kept: 0, changedMeanwhile: 0, lostForGood: 0, unreadable: 0, damaged: 0, ...o } }) as never;
    const says = (o: object, applied: boolean, oldRead?: boolean) => { const v = reseal.verdict(c(o), applied, oldRead); return [v.code, v.line]; };
    for (const applied of [true, false]) {
      expect(says({}, applied)).toEqual([0, expect.stringContaining('Nothing is left in this database')]);
      expect(says({ stale: 2, kept: 2 }, applied)).toEqual([2, expect.stringMatching(/2 can not .*must stay in FIELD_KEYS\. Running again changes nothing/)]);
      expect(says({ stale: 3, kept: 1, unreadable: 1, changedMeanwhile: 1 }, applied)).toEqual([2, expect.stringMatching(/^1 did not open.*Do not retire a key\.$/)]);
    }
    expect(says({ stale: 3, kept: 1 }, false)).toEqual([2, expect.stringMatching(/^2 can still be moved: run with --apply\. Do not retire/)]);
    for (const [o, code] of [[{}, 0], [{ stale: 2, kept: 2 }, 2]] as const) expect([String(says(o, true)[1]).includes('ALLOW_LEGACY'), says(o, true, true)], 'the next step, while old values can still be read').toEqual([false, [code, expect.stringContaining('Next: set ALLOW_LEGACY_FIELD_FORMAT=false')]]);
    expect(says({ unreadable: 3, damaged: 2 }, true, true)).toEqual([2, expect.stringMatching(/^3 did not open, 2 of them under a key this server holds.*Do not retire a key\.$/)]);
    expect(says({ stale: 3, resealed: 3 }, true)[0], 'all moved').toBe(0);
    for (const applied of [true, false]) expect(says({ lostForGood: 2 }, applied), 'recorded as lost: no reason to keep a key, but said').toEqual([0, expect.stringMatching(/^Nothing is left in this database\. 2 recorded as lost for good/)]);
    expect(says({ stale: 1, kept: 1, lostForGood: 2 }, true)).toEqual([2, expect.stringContaining('2 recorded as lost for good')]);
    expect(says({ lostForGood: 2, unreadable: 1 }, true)[0]).toBe(2);
    expect(says({ stale: 3, resealed: 2, changedMeanwhile: 1 }, true)).toEqual([2, expect.stringMatching(/^1 can still be moved/)]);
  });

  it('the command-line tool, as in the production image (no source, no Vite): counts by default, writes only with --apply, says what is left', async () => {
    const { execFile } = await import('node:child_process'), fs = await import('node:fs'), os = await import('node:os'), path = await import('node:path');
    const sh = (cwd: string, args: string[], env: NodeJS.ProcessEnv = process.env) => new Promise<{ code: number; out: string }>((done) =>
      execFile('node', args, { cwd, env, timeout: 60_000 }, (err, stdout, stderr) => done({ code: err ? Number((err as { code?: number }).code) : 0, out: stdout + stderr })));
    expect(await sh('.', ['tools/build-rekey.mjs'])).toEqual({ code: 0, out: '' });
    // what the Dockerfile's runtime stage copies, and nothing else of ours
    const image = fs.mkdtempSync(path.join(os.tmpdir(), 'rekey-image-'));
    try {
      const copied = [...fs.readFileSync('Dockerfile', 'utf8').matchAll(/^COPY --from=build .*\/app\/(\S+) /gm)].map((m) => m[1]);
      expect(copied).toEqual(expect.arrayContaining(['build', 'tools', 'node_modules']));
      expect(copied).not.toContain('src');
      fs.mkdirSync(path.join(image, 'build')); fs.cpSync('build/tools', path.join(image, 'build/tools'), { recursive: true });
      fs.cpSync('tools', path.join(image, 'tools'), { recursive: true });
      fs.symlinkSync(path.resolve('node_modules'), path.join(image, 'node_modules')); fs.copyFileSync('package.json', path.join(image, 'package.json'));
      const run = (args: string[], env?: NodeJS.ProcessEnv) => sh(image, ['tools/rekey-fields.mjs', ...args], env), named = ['--by', 'test', '--reason', 'synthetic test'];
      const rows = await oldRows();
      const checked = await run(named);
      expect(checked.code, checked.out).toBe(2);
      expect(checked.out).toContain('counted only, no field was changed');
      expect(checked.out).toContain('active key id 1');
      const secrets = [rows.me, rows.ticket, rows.shareId, ...Object.values(WORDS), process.env.CLINICAL_FIELD_KEY!, new URL(process.env.PG_URL_CLINICAL!).password];
      for (const v of secrets) expect(checked.out, 'never a value, an id, a key or a login').not.toContain(v);
      expect(keyIdOf((await rows.raw()).ticket), 'still v1').toBeNull();
      const last = await lastAudit(), ran = await run([...named, '--apply', '--batch', '3']);
      expect((await auditSince(last)).map((e) => e.event_type), 'it says so, and it is so').toEqual(['field.reseal_started', 'field.reseal']);
      expect(ran.out).toContain('applied; start and end are in the audit log');
      expect(keyIdOf((await rows.raw()).ticket)).toBe(1);
      const left = reseal.verdict(await reseal.resealAll(why), false, reseal.readsOldFormat()); // other suites leave damaged values on purpose
      const after = await run([...named]);
      expect([after.code, ran.code]).toEqual([left.code, left.code]);
      expect(after.out.trim().split('\n').at(-1)).toBe(left.line);
      for (const [args, says] of [[['--batch', '0', ...named], 'whole number'], [['--check', ...named], 'unknown argument'], [[], 'both needed; nothing was read']] as const) {
        const r = await run([...args]); expect([r.code, r.out.includes(says)], says).toEqual([1, true]);
      }
      const { PG_URL_MONITOR: _m, ...noMonitor } = process.env;
      expect(await run(named, noMonitor), 'no monitor, so no alert: it does not start').toEqual({ code: 1, out: 'rekey-fields: PG_URL_MONITOR is not set for this process; nothing was done\n' });
      // the release, with the real bundles: these stored values, and settings that hold another key
      for (const step of ['migrate', 'provision-db']) fs.writeFileSync(path.join(image, `tools/${step}.mjs`), '');
      // a key of the kind a server really has: the release refuses one like the example's, all the same byte
      const OTHER = randomBytes(32).toString('hex');
      const release = (env: NodeJS.ProcessEnv) => sh(image, ['tools/release.mjs'], { ...process.env, RELEASE_WITH_KEY_PROBLEMS: undefined, ...env }), other = { CLINICAL_FIELD_KEY: OTHER, FIELD_KEYS: undefined, FIELD_ACTIVE_KEY_ID: undefined };
      const stopped = await release(other), through = await release({ ...other, RELEASE_WITH_KEY_PROBLEMS: 'wrong-keys' }), bad = await release({ CLINICAL_FIELD_KEY: undefined, FIELD_KEYS: undefined, FIELD_ACTIVE_KEY_ID: undefined });
      expect([stopped.code, stopped.out.includes('1 key(s) do not open the staff values under them'), stopped.out.includes(OTHER)], stopped.out).toEqual([1, true, false]);
      expect([through.code, through.out.includes('Take it away after this release')], through.out).toEqual([0, true]);
      expect([bad.code, bad.out.includes('REFUSING TO START')], bad.out).toEqual([1, true]);
      const { PG_URL_AUDIT: _a, ...noAudit } = process.env;
      expect(await run(named, noAudit)).toEqual({ code: 1, out: 'rekey-fields: PG_URL_AUDIT is not set for this process; nothing was done\n' });
      const wrong = await run(named, { ...process.env, FIELD_KEYS: `2:${SECOND_KEY}`, FIELD_ACTIVE_KEY_ID: '2' });
      expect([wrong.code, wrong.out.includes('REFUSING TO START'), wrong.out.includes(SECOND_KEY)]).toEqual([1, true, false]);
      const gone = await run(named, { ...process.env, PG_URL_OPERATIONAL: 'postgres://u:synthetic-pass@localhost:1/none' });
      expect([gone.code, gone.out.includes('failed (ECONNREFUSED)'), gone.out.includes('synthetic-pass')]).toEqual([1, true, false]);
      fs.rmSync(path.join(image, 'build/tools'), { recursive: true });
      expect((await run(named)).out).toContain('the bundle is missing');
    } finally { fs.rmSync(image, { recursive: true, force: true }); }
  }, 180_000);
});
