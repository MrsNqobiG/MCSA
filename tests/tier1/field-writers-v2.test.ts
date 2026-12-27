import { describe, it, expect, beforeAll } from 'vitest';
import pg from 'pg';
import { randomBytes, randomUUID } from 'node:crypto';

/**
 * Key rotation, part A (WP-4: every writer on the bound format). Until now every live writer used the v1 field format
 * (crypto.ts encryptField): no key id, so the key can never be rotated without losing every row, and no binding, so a
 * value copied from one row or column into another still opened there (a help request's words shown as a goal title).
 * Every writer now seals with seal(purpose, rowRef): MCS2, the active key id, bound to its column (purpose) and its row.
 * Every reader opens with open(), which still reads a v1 row written before this change (until legacy reading is turned
 * off after the re-seal tool has run: part B). The MFA half-sign-in token is a cookie the holder controls and lives ten
 * minutes: it is v2-only from now on (a token from before the change asks for the passphrase again).
 * Tier 1: real database, synthetic people and text.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.PG_URL_AUDIT && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 field-writers-v2 SKIPPED: database not configured. Not closable on a skip.');

const MCS2 = Buffer.from('MCS2', 'latin1');
const isV2 = (b: Buffer) => Buffer.isBuffer(b) && b.subarray(0, 4).equals(MCS2);

describe.skipIf(!HAVE_DB)('every field writer seals bound to its column and row (key rotation part A)', () => {
  let id: typeof import('../../src/lib/server/identity');
  let crypto: typeof import('../../src/lib/server/crypto');
  let op: pg.Pool, cl: pg.Pool;
  const join = async (role: 'member' | 'expert' = 'member') => {
    const res = await id.signUp({ handle: 'K_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId as string;
  };
  /** opens under this purpose and row, and under no other row */
  const bound = (purpose: Parameters<typeof crypto.open>[0], rowRef: string, blob: Buffer) => {
    expect(isV2(blob), `${purpose}: the MCS2 format with a key id`).toBe(true);
    expect(() => crypto.open(purpose, randomUUID(), blob), `${purpose}: another row cannot open it`).toThrow('field could not be opened');
    return crypto.open(purpose, rowRef, blob);
  };

  beforeAll(async () => {
    id = await import('../../src/lib/server/identity');
    crypto = await import('../../src/lib/server/crypto');
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL });
    cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    return async () => { await op.end(); await cl.end(); };
  });

  it('a help request\'s words: sealed to the ticket', async () => {
    const triage = await import('../../src/lib/server/triage');
    const t = await triage.raiseTicket({ raisedBy: null, source: 'manual', text: 'synthetic words for the key test' });
    const row = (await cl.query(`SELECT content_enc FROM clinical.crisis_tickets WHERE id = $1`, [t.ticketId])).rows[0];
    expect(bound('crisis.ticket.content', t.ticketId, row.content_enc)).toBe('synthetic words for the key test');
  });

  it('a check-in\'s mood: sealed to the check-in, still padded to one width (L303)', async () => {
    const checkin = await import('../../src/lib/server/checkin');
    const me = await join();
    expect((await checkin.storeCheckin(me, 'okay')).ok).toBe(true);
    expect((await checkin.storeCheckin(me, 'heavy')).ok).toBe(true);
    const rows = (await cl.query(`SELECT id, mood_enc FROM clinical.checkins WHERE account_ref = $1 ORDER BY at`, [me])).rows;
    expect(rows.map((r) => bound('clinical.checkin.mood', r.id, r.mood_enc).replace(/\0+$/, ''))).toEqual(['okay', 'heavy']);
    expect(new Set(rows.map((r) => (r.mood_enc as Buffer).length)).size, 'the stored size never tells the mood').toBe(1);
  });

  it('an expert\'s registration number: sealed to his account', async () => {
    const ex = await import('../../src/lib/server/experts');
    const e = await join('expert');
    expect(await ex.saveProfile(e, { profession: 'Psychologist', years: '3–5', registration: 'PS-0000000-SYNTH', languages: ['English'] })).toEqual({ ok: true });
    const row = (await op.query(`SELECT registration_number_enc FROM operational.expert_profiles WHERE account_id = $1`, [e])).rows[0];
    expect(bound('expert.registration', e, row.registration_number_enc)).toBe('PS-0000000-SYNTH');
  });

  it('the MFA half-sign-in token: sealed for its purpose only; a v1 token (or any other column\'s value) is refused', async () => {
    const mfa = await import('../../src/lib/server/mfa');
    const token = mfa.sealPending('sign-in', { accountId: 'synthetic-account', exp: Date.now() + 60_000 });
    expect(isV2(Buffer.from(token, 'base64url'))).toBe(true);
    expect(mfa.openPending<{ accountId: string; exp: number }>('sign-in', token)?.accountId).toBe('synthetic-account');
    const v1 = crypto.encryptField(JSON.stringify({ accountId: 'synthetic-account', exp: Date.now() + 60_000 })).toString('base64url');
    expect(mfa.openPending('sign-in', v1), 'a v1 token: asked for the passphrase again').toBeNull();
    const asTicket = crypto.seal('crisis.ticket.content', 'mfa-pending', JSON.stringify({ accountId: 'x', exp: Date.now() + 60_000 })).toString('base64url');
    expect(mfa.openPending('sign-in', asTicket), 'a value sealed for another column').toBeNull();
    expect(JSON.parse(crypto.open('auth.mfa_pending', 'mfa-pending:sign-in', Buffer.from(token, 'base64url'))).accountId, 'bound to its kind').toBe('synthetic-account');
  });

  it('a shared goal\'s title, step and his grootman\'s tweak: sealed to the share, each to its own column', async () => {
    const gm = await import('../../src/lib/server/grootman');
    const man = await join(), groot = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    const r = await gm.shareGoal(man, { title: 'SYNTH walk daily', step: 'after supper', daysShowedUp: 2, consented: true });
    if (!r.ok) throw new Error('share failed');
    expect(await gm.suggestTweak(groot, r.shareId.toUpperCase(), 'try mornings'), 'an id in capitals: his words must still open').toBe(true);
    const row = (await op.query(`SELECT title_enc, step_enc, tweak_enc FROM operational.goal_shares WHERE id = $1`, [r.shareId])).rows[0];
    expect(bound('grootman.goal.title', r.shareId, row.title_enc)).toBe('SYNTH walk daily');
    expect(bound('grootman.goal.step', r.shareId, row.step_enc)).toBe('after supper');
    expect(bound('grootman.goal.tweak', r.shareId, row.tweak_enc)).toBe('try mornings');
    expect(() => crypto.open('grootman.goal.step', r.shareId, row.title_enc), 'the title cannot be read as the step').toThrow();
    expect((await gm.sharedForGrootman(groot)).find((s) => s.shareId === r.shareId)).toMatchObject({ title: 'SYNTH walk daily', step: 'after supper', tweak: 'try mornings' });
    expect(await gm.coSign(groot, r.shareId)).toBe(true);
    const mine = (await gm.mySharedGoals(man)).find((x) => x.shareId === r.shareId);
    expect(mine, 'his own page opens the title and the tweak with the share\'s id').toMatchObject({ title: 'SYNTH walk daily', tweak: 'try mornings' });
    expect(mine?.cosignedAt).toEqual(expect.any(String));
    expect((await gm.shareGoal(man, { title: 'SYNTH walk daily', step: 'again', daysShowedUp: 3, consented: true })), 'the same title is still found (a decrypt-compare)').toEqual({ ok: true, shareId: r.shareId });
  });

  it('a plan a brother is asked to back: title, step and his suggestion, each sealed to the ask and its own column', async () => {
    const pb = await import('../../src/lib/server/plan-backers');
    const { rows: men } = await op.query(`INSERT INTO operational.plan_backers (owner_id, backer_id, plan_ref, title_enc, step_enc, days_showed_up, wording_version)
      VALUES ($1, $2, $3, $4, $5, 1, 'synthetic') RETURNING id, owner_id, backer_id`, [await join(), await join(), randomUUID(), crypto.encryptField('OLD plan'), crypto.encryptField('OLD step')]);
    const { id: ask, owner_id: owner, backer_id: backer } = men[0];
    const seen = async () => (await op.query(`SELECT title_enc, step_enc, tweak_enc FROM operational.plan_backers WHERE id = $1`, [ask])).rows[0];
    expect((await pb.myBackers(owner))[0], 'a v1 row still reads').toMatchObject({ title: 'OLD plan', tweak: null });
    expect((await pb.backersExport(owner))[0]).toMatchObject({ title: 'OLD plan', step: 'OLD step', suggestion: null });
    await op.query(`UPDATE operational.plan_backers SET title_enc = $2, step_enc = $3, tweak_enc = $4 WHERE id = $1`,
      [ask, crypto.seal('plan.backer.title', ask, 'SYNTH plan'), crypto.seal('plan.backer.step', ask, 'SYNTH step'), crypto.seal('plan.backer.tweak', ask, 'SYNTH line')]);
    expect((await pb.myBackers(owner))[0]).toMatchObject({ title: 'SYNTH plan', tweak: 'SYNTH line' });
    expect((await pb.backersExport(backer))[0]).toMatchObject({ suggestion: 'SYNTH line' });
    expect(bound('plan.backer.title', ask, (await seen()).title_enc)).toBe('SYNTH plan');
  });

  it('a Brothers Fund note and the admin\'s answer: sealed to the request', async () => {
    const fund = await import('../../src/lib/server/brothers-fund');
    const me = await join(), admin = await join();
    expect((await fund.enterMoney(admin, 50, randomUUID())).ok, 'the fund takes requests only while it holds money').toBe(true);
    expect(await fund.askFund(me, { what: 'ticket', note: 'SYNTH note' } as never)).toEqual({ ok: true });
    const r = (await op.query(`SELECT id, note_enc FROM operational.fund_requests WHERE asker_id = $1`, [me])).rows[0];
    expect(bound('fund.request.note', r.id, r.note_enc)).toBe('SYNTH note');
    expect(await fund.decideFund(admin, r.id.toUpperCase(), { outcome: 'declined', answer: 'SYNTH answer' })).toEqual({ ok: true });
    expect(bound('fund.request.answer', r.id, (await op.query(`SELECT answer_enc FROM operational.fund_requests WHERE id = $1`, [r.id])).rows[0].answer_enc)).toBe('SYNTH answer');
    expect(await fund.fundExport(me)).toMatchObject([{ note: 'SYNTH note', answer: 'SYNTH answer' }]);
  });

  it('a note to the team and its answer: sealed to the note', async () => {
    const contact = await import('../../src/lib/server/contact');
    const me = await join(), admin = await join();
    expect(await contact.sendNote(me, { ref: randomUUID(), topic: 'idea', words: 'SYNTH words' })).toEqual({ ok: true });
    const n = (await op.query(`SELECT id, body_enc FROM operational.contact_notes WHERE account_id = $1`, [me])).rows[0];
    expect(bound('contact.note.body', n.id, n.body_enc)).toBe('SYNTH words');
    expect(await contact.answerNote(admin, n.id.toUpperCase(), 'SYNTH reply')).toBe(true);
    expect(await contact.myNotes(me)).toMatchObject([{ words: 'SYNTH words', answer: 'SYNTH reply' }]);
  });

  it('a staff phone: sealed to its address hash, so adding the same phone again (the row keeps its id) still opens', async () => {
    const push = await import('../../src/lib/server/staff-push');
    const a = await join('expert'), b = await join('expert');
    const endpoint = 'https://fcm.googleapis.com/fcm/send/SYNTH-' + randomUUID();
    const sub = { endpoint, keys: { p256dh: 'B'.repeat(87), auth: 'A'.repeat(22) } };
    expect(await push.addDevice(a, { subscription: sub, userAgent: 'Android' })).toBe('added');
    const first = (await op.query(`SELECT id, encode(endpoint_hash, 'hex') AS h, sub_enc FROM operational.staff_alert_devices WHERE account_id = $1`, [a])).rows[0];
    expect(await push.addDevice(b, { subscription: sub, userAgent: 'Android' })).toBe('added');
    const again = (await op.query(`SELECT id, encode(endpoint_hash, 'hex') AS h, sub_enc FROM operational.staff_alert_devices WHERE account_id = $1`, [b])).rows[0];
    expect(again.id, 'the row is kept').toBe(first.id);
    for (const r of [first, again]) expect(JSON.parse(bound('staff.alert.device', r.h, r.sub_enc)).endpoint).toBe(endpoint);
    await op.query(`DELETE FROM operational.staff_alert_devices WHERE id = $1`, [first.id]);
  });

  it('no live writer or reader uses the old unbound format any more (source check): only crypto.ts itself does', async () => {
    const fs = await import('node:fs'), path = await import('node:path');
    const users: string[] = [];
    const walk = (d: string) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (/\.(ts|js|svelte)$/.test(e.name) && /\b(en|de)cryptField\b/.test(fs.readFileSync(p, 'utf8'))) users.push(p); } };
    walk('src');
    expect(users).toEqual([path.join('src', 'lib', 'server', 'crypto.ts')]);
  });

  it('an expert with no registration number: nothing is sealed', async () => {
    const ex = await import('../../src/lib/server/experts');
    const me = await join('expert');
    expect(await ex.saveProfile(me, { profession: 'Counsellor', years: '3–5', registration: '', languages: ['English'] })).toEqual({ ok: true });
    expect((await op.query(`SELECT registration_number_enc FROM operational.expert_profiles WHERE account_id = $1`, [me])).rows[0].registration_number_enc).toBeNull();
  });

  it('rows written in v1 before this change still read everywhere (until part B re-seals them)', async () => {
    const rights = await import('../../src/lib/server/rights');
    const gm = await import('../../src/lib/server/grootman');
    const ex = await import('../../src/lib/server/experts');
    const me = await join('expert');
    const v1 = (t: string) => crypto.encryptField(t);
    await cl.query(`INSERT INTO clinical.crisis_tickets (raised_by, source, content_enc, status) VALUES ($1, 'manual', $2, 'open')`, [me, v1('old v1 words')]);
    await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app')`, [me, v1('low')]);
    expect(await ex.saveProfile(me, { profession: 'Psychologist', years: '3–5', registration: 'placeholder', languages: ['English'] })).toEqual({ ok: true });
    await op.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [me, v1('PS-OLD-V1')]);
    const out = await rights.exportData(me) as unknown as { helpRequests: { text: string | null }[]; checkIns: { mood: string }[] };
    expect(out.helpRequests.map((h) => h.text)).toEqual(['old v1 words']);
    expect(out.checkIns.map((c) => c.mood)).toEqual(['low']);
    await op.query(`UPDATE operational.expert_profiles SET submitted_at = now() WHERE account_id = $1`, [me]); // as if submitted (the upload path is tested in experts.test.ts)
    const admin = await join();
    await op.query(`UPDATE operational.accounts SET role = 'admin' WHERE id = $1`, [admin]);
    // an upper-case id from a staff form still finds and opens the row (the value is opened with the row's own id)
    expect(await ex.revealRegistration({ accountId: admin, role: 'admin' }, me.toUpperCase(), 'synthetic key-rotation check')).toEqual({ ok: true, registration: 'PS-OLD-V1' });
    const man = await join(), groot = await join();
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, groot]);
    const r = await gm.shareGoal(man, { title: 'placeholder', step: 'placeholder', daysShowedUp: 1, consented: true });
    if (!r.ok) throw new Error('share failed');
    await op.query(`UPDATE operational.goal_shares SET title_enc = $2, step_enc = $3, tweak_enc = $4 WHERE id = $1`, [r.shareId, v1('OLD title'), v1('OLD step'), v1('OLD tweak')]);
    expect((await gm.sharedForGrootman(groot)).find((s) => s.shareId === r.shareId)).toMatchObject({ title: 'OLD title', step: 'OLD step', tweak: 'OLD tweak' });
  });

  it('a value moved from one ticket to another no longer opens there (it did in v1)', async () => {
    const triage = await import('../../src/lib/server/triage');
    const a = await triage.raiseTicket({ raisedBy: null, source: 'manual', text: 'words of ticket A' });
    const b = await triage.raiseTicket({ raisedBy: null, source: 'manual', text: 'words of ticket B' });
    const blobA = (await cl.query(`SELECT content_enc FROM clinical.crisis_tickets WHERE id = $1`, [a.ticketId])).rows[0].content_enc as Buffer;
    expect(() => crypto.open('crisis.ticket.content', b.ticketId, blobA)).toThrow('field could not be opened');
  });
});
