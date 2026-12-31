import { describe, it, expect, beforeAll, vi, afterEach } from 'vitest';
import pg from 'pg';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import { COLUMNS } from '../../src/lib/server/field-reseal';

/**
 * L942: one stored value that does not open never hides the rest: not in his own file, not in a list, not on a staff desk.
 * And nobody agrees to, answers or pays out on words he could not read. The real database, synthetic people and words.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_CLINICAL && process.env.CLINICAL_FIELD_KEY);
if (!HAVE_DB) console.error('TIER-1 every-list-survives SKIPPED: database not configured. Not closable on a skip.');

/** Not in his file, each for a reason: a new column must be read in the file, or be named here. */
const NOT_IN_FILE: Record<string, string> = {
  'auth.totp_secret': 'a secret: his file never holds one', 'staff.alert.device': 'a push address: the file names the phone, not the address'
};

describe.skipIf(!HAVE_DB)('one value that does not open (Tier 1)', () => {
  let op: pg.Pool, cl: pg.Pool, crypto: typeof import('../../src/lib/server/crypto'), metrics: typeof import('../../src/lib/server/metrics');
  let gm: typeof import('../../src/lib/server/grootman'), pb: typeof import('../../src/lib/server/plan-backers'), fund: typeof import('../../src/lib/server/brothers-fund'), contact: typeof import('../../src/lib/server/contact');
  let man: string, brother: string, admin: { accountId: string; role: string };
  const LOST = () => crypto.NOT_READABLE, bad = () => randomBytes(60);
  const join = async (role: 'member' | 'expert' = 'member') => {
    const res = await (await import('../../src/lib/server/identity')).signUp({ handle: 'L_' + randomBytes(5).toString('hex'), passphrase: 'correct horse battery', role, acks: [true, true, true], consents: [true, true, false, false] });
    if (!res.ok) throw new Error('signup failed');
    return res.accountId as string;
  };
  const counted = () => (metrics.snapshotAndReset().failOpen as Record<string, number>).field_unreadable;
  const plan = async (owner: string, backer: string, title: Buffer | string, step: Buffer | string = 'SYNTH step', tweak: Buffer | null = null) => {
    const id = randomUUID(), s = (p: 'title' | 'step', v: Buffer | string) => (typeof v === 'string' ? crypto.seal(`plan.backer.${p}`, id, v) : v);
    await op.query(`INSERT INTO operational.plan_backers (id, owner_id, backer_id, plan_ref, title_enc, step_enc, tweak_enc, days_showed_up, wording_version) VALUES ($1, $2, $3, $4, $5, $6, $7, 1, 'synthetic')`, [id, owner, backer, randomUUID(), s('title', title), s('step', step), tweak]);
    return id;
  };
  const note = async (who: string, words: Buffer | string) => {
    const id: string = randomUUID();
    await op.query(`INSERT INTO operational.contact_notes (id, account_id, client_ref, topic, body_enc) VALUES ($1, $2, $3, 'idea', $4)`, [id, who, randomUUID(), typeof words === 'string' ? crypto.seal('contact.note.body', id, words) : words]);
    return id;
  };
  beforeAll(async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    op = new pg.Pool({ connectionString: process.env.PG_URL_OPERATIONAL }); cl = new pg.Pool({ connectionString: process.env.PG_URL_CLINICAL });
    crypto = await import('../../src/lib/server/crypto'); metrics = await import('../../src/lib/server/metrics');
    gm = await import('../../src/lib/server/grootman'); pb = await import('../../src/lib/server/plan-backers'); fund = await import('../../src/lib/server/brothers-fund'); contact = await import('../../src/lib/server/contact');
    man = await join(); brother = await join(); admin = { accountId: await join(), role: 'admin' };
    const crew = 'k-' + randomBytes(5).toString('hex'), code = crew.slice(2, 10).toUpperCase().replace(/[01]/g, 'Z');
    const owner = new pg.Pool({ connectionString: process.env.PG_URL_OWNER });
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, code, status, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $1, 'synthetic', 'English', 'synthetic', $2, 'open', 'synthetic', 1, 600)`, [crew, code]);
    await owner.end();
    for (const m of [man, brother]) await op.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 'synthetic')`, [crew, m]);
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [man, brother]);
    return async () => { await op.end(); await cl.end(); };
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('his own file: every stored value of his is damaged, and the file still comes with each one marked', async () => {
    const me = await join('expert');
    const ticket = (await (await import('../../src/lib/server/triage')).raiseTicket({ raisedBy: me, source: 'help', hint: 'not_safe', text: 'SYNTH' })).ticketId;
    await cl.query(`UPDATE clinical.crisis_tickets SET content_enc = $2 WHERE id = $1`, [ticket, bad()]);
    await cl.query(`INSERT INTO clinical.care_messages (id, ticket_id, sender_role, sender_ref, body_enc) VALUES ($1, $2, 'member', $3, $4)`, [randomUUID(), ticket, me, bad()]);
    await cl.query(`INSERT INTO clinical.checkins (account_ref, mood_enc, source) VALUES ($1, $2, 'app')`, [me, bad()]);
    const q = randomUUID();
    await cl.query(`INSERT INTO clinical.expert_questions (id, asked_by, expert_ref, pro_type, question_enc) VALUES ($1, $2, $3, 'gp', $4)`, [q, me, brother, bad()]);
    await cl.query(`UPDATE clinical.expert_questions SET answer_enc = $2, answered_at = now() WHERE id = $1`, [q, bad()]);
    expect(await (await import('../../src/lib/server/experts')).saveProfile(me, { profession: 'Psychologist', years: '3–5', registration: 'SYNTH', languages: ['English'] })).toEqual({ ok: true });
    await op.query(`UPDATE operational.expert_profiles SET registration_number_enc = $2 WHERE account_id = $1`, [me, bad()]);
    await op.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, $2)`, [me, bad()]);
    await op.query(`INSERT INTO operational.mentorship (member_id, grootman_id) VALUES ($1, $2)`, [me, await join()]);
    const s = await gm.shareGoal(me, { title: 'SYNTH', step: 'SYNTH', daysShowedUp: 1, consented: true });
    if (!s.ok) throw new Error('share failed');
    await op.query(`UPDATE operational.goal_shares SET title_enc = $2, step_enc = $3, tweak_enc = $4 WHERE id = $1`, [s.shareId, bad(), bad(), bad()]);
    await plan(me, brother, bad(), bad(), bad());
    await op.query(`INSERT INTO operational.fund_requests (asker_id, what, note_enc, outcome, answer_enc, decided_at) VALUES ($1, 'course', $2, 'declined', $3, now())`, [me, bad(), bad()]);
    await op.query(`UPDATE operational.contact_notes SET answer_enc = $2, answered_at = now() WHERE id = $1`, [await note(me, bad()), bad()]);
    counted();
    const file = JSON.stringify(await (await import('../../src/lib/server/rights')).exportData(me));
    const expected = COLUMNS.filter((c) => !(c.purpose in NOT_IN_FILE)).length;
    expect(file.split(LOST()).length - 1, 'one mark for each column his file reads').toBe(expected);
    expect(counted(), 'and the monitor hears of each').toBe(expected);
  });

  it('his shared goals and his grootman\'s list: the good one is there, he can share another, and nobody co-signs the lost one', async () => {
    const [a, b] = [await gm.shareGoal(man, { title: 'SYNTH good', step: 's', daysShowedUp: 1, consented: true }), await gm.shareGoal(man, { title: 'SYNTH lost', step: 's', daysShowedUp: 1, consented: true })];
    if (!a.ok || !b.ok) throw new Error('share failed');
    const m = (await op.query(`SELECT mentorship_id AS id FROM operational.goal_shares WHERE id = $1`, [a.shareId])).rows[0].id;
    await op.query(`UPDATE operational.goal_shares SET title_enc = $2 WHERE id = $1`, [b.shareId, bad()]);
    for (const list of [await gm.mySharedGoals(man), await gm.sharedForGrootman(brother), (await gm.menteeShares(brother, m))!.shares]) expect(list.map((x) => x.title).sort()).toEqual([LOST(), 'SYNTH good']);
    await op.query(`UPDATE operational.goal_shares SET step_enc = $2, tweak_enc = $2 WHERE id = $1`, [b.shareId, bad()]);
    for (const list of [await gm.mySharedGoals(man), await gm.sharedForGrootman(brother), (await gm.menteeShares(brother, m))!.shares]) expect(list.find((x) => x.shareId === b.shareId)).toMatchObject({ step: LOST(), stepLost: true, tweak: null, tweakLost: true });
    await op.query(`UPDATE operational.goal_shares SET tweak_enc = $2 WHERE id = $1`, [a.shareId, crypto.seal('grootman.goal.tweak', a.shareId, 'SYNTH tip')]);
    for (const list of [await gm.mySharedGoals(man), await gm.sharedForGrootman(brother), (await gm.menteeShares(brother, m))!.shares]) expect(list.find((x) => x.shareId === a.shareId), 'the good one, all of it').toMatchObject({ title: 'SYNTH good', titleLost: false, step: 's', stepLost: false, tweak: 'SYNTH tip', tweakLost: false });
    await op.query(`UPDATE operational.goal_shares SET tweak_enc = NULL WHERE id = $1`, [a.shareId]);
    await op.query(`UPDATE operational.goal_shares SET tweak_enc = NULL WHERE id = $1`, [b.shareId]);
    expect(await gm.shareGoal(man, { title: 'SYNTH good', step: 's', daysShowedUp: 1, consented: true }), 'the same one is still found').toEqual(a);
    expect((await gm.shareGoal(man, { title: 'SYNTH third', step: 's', daysShowedUp: 1, consented: true })).ok).toBe(true);
    for (const enc of ['title_enc', 'step_enc']) {
      await op.query(`UPDATE operational.goal_shares SET title_enc = $2, step_enc = $3 WHERE id = $1`, [b.shareId, crypto.seal('grootman.goal.title', b.shareId, 't'), crypto.seal('grootman.goal.step', b.shareId, 's')]);
      await op.query(`UPDATE operational.goal_shares SET ${enc} = $2 WHERE id = $1`, [b.shareId, bad()]);
      await expect(gm.coSign(brother, b.shareId), enc).rejects.toBeInstanceOf(crypto.NotReadable);
      await expect(gm.suggestTweak(brother, b.shareId, 'x'), enc).rejects.toBeInstanceOf(crypto.NotReadable);
    }
    expect((await op.query(`SELECT cosigned_at, tweak_enc FROM operational.goal_shares WHERE id = $1`, [b.shareId])).rows[0]).toEqual({ cosigned_at: null, tweak_enc: null });
    expect([await gm.coSign(brother, randomUUID()), await gm.coSign(man, a.shareId), await gm.suggestTweak(brother, a.shareId, ' '), await gm.coSign(brother, a.shareId.toUpperCase())]).toEqual([false, false, false, true]);
    // his grootman's page says why nothing happened
    for (const [path, page, params] of [['his page', await import('../../src/routes/grootman/[id]/+page.server'), { id: m }], ['the goal', await import('../../src/routes/grootman/[id]/cosign/[shareId]/+page.server'), { id: m, shareId: b.shareId }]] as const) {
      const actions = page.actions as Record<string, unknown>;
      for (const act of ['cosign', 'tweak']) expect(await ask(actions[act], brother, params, { shareId: b.shareId, line: 'x' }), `${path} ${act}`).toEqual([409, crypto.NOT_READ]);
    }
  });
  const ask = async (action: unknown, who: string, params: object, fields: Record<string, string>, role = 'member') => {
    const body = new FormData(); for (const [k, v] of Object.entries(fields)) body.set(k, v);
    const r = await (action as (e: unknown) => Promise<{ status?: number; data?: { message: string } }>)({ params, request: new Request('http://x/', { method: 'POST', body }), locals: { session: { id: 's', accountId: who, handle: 'x', role, expertStatus: null, mfaEnrolled: true } } });
    return [r.status, r.data?.message];
  };

  it('plans to back: both men keep their lists; he may pass on a lost one, never back it or suggest on it', async () => {
    const good = await plan(man, brother, 'SYNTH good'), noTitle = await plan(man, brother, bad()), noStep = await plan(man, brother, 'SYNTH no step', bad(), bad());
    expect((await pb.myBackers(man)).map((x) => [x.title, x.tweak, x.tweakLost])).toEqual([['SYNTH good', null, false], [LOST(), null, false], ['SYNTH no step', null, true]]);
    expect((await pb.askedOfMe(brother)).map((x) => `${x.title} ${x.step}`).sort()).toEqual([`${LOST()} SYNTH step`, 'SYNTH good SYNTH step', `SYNTH no step ${LOST()}`].sort());
    expect((await pb.openAsk(brother, noTitle))?.title).toBe(LOST());
    expect([(await pb.openAsk(brother, good))?.lost, (await pb.openAsk(brother, noTitle))?.lost, (await pb.openAsk(brother, noStep))?.lost], 'one lost part is enough').toEqual([false, true, true]);
    const { actions } = await import('../../src/routes/cosign/[id]/+page.server');
    for (const id of [noTitle, noStep]) {
      await expect(pb.answerAsk(brother, id, { as: 'cosigned' })).rejects.toBeInstanceOf(crypto.NotReadable);
      await expect(pb.answerAsk(brother, id, { as: 'tweak', line: 'x' })).rejects.toBeInstanceOf(crypto.NotReadable);
      expect(await ask(actions.cosign, brother, { id }, {})).toEqual([409, crypto.NOT_READ]);
      expect((await op.query(`SELECT answer FROM operational.plan_backers WHERE id = $1`, [id])).rows[0].answer).toBeNull();
      expect(await pb.answerAsk(brother, id, { as: 'declined' })).toEqual({ ok: true });
    }
    expect([await pb.answerAsk(brother, 'x', { as: 'cosigned' }), await pb.answerAsk(man, good, { as: 'cosigned' }), await pb.answerAsk(brother, good.toUpperCase(), { as: 'cosigned' })])
      .toEqual([{ ok: false, reason: 'not_found' }, { ok: false, reason: 'not_found' }, { ok: true }]);
  });

  it('the desks: every other note and request is there; the lost one is not answered and no money moves on it', async () => {
    const good = await note(man, 'SYNTH good note'), lost = await note(man, bad());
    const list = async () => { const d = await contact.contactDesk(admin); return { notes: d.notes.filter((n) => [good, lost].includes(n.id)), lost: d.lost.filter((n) => [good, lost].includes(n.id)) }; };
    const all = await list();
    expect([all.notes.map((n) => n.words), all.lost.map((n) => [n.id, n.told])], 'the lost one stands apart').toEqual([['SYNTH good note'], [[lost, false]]]);
    expect(JSON.stringify(all), 'no account id goes to the page').not.toContain(man);
    const log = (await (await import('../../src/lib/server/access-log')).accessLogFor(man)).map((l) => l.what as string);
    expect([log.filter((w) => w === 'contact_note').length, log.filter((w) => w === 'contact_note_lost').length], 'his log: one was read, one was not').toEqual([1, 1]);
    expect((await contact.myNotes(man)).map((n) => n.words).sort()).toEqual([LOST(), 'SYNTH good note']);
    await expect(contact.answerNote(admin.accountId, lost, 'x')).rejects.toBeInstanceOf(crypto.NotReadable);
    const desk = await import('../../src/routes/admin/contact/+page.server');
    expect(await ask(desk.actions.answer, admin.accountId, {}, { id: lost, answer: 'x' }, 'admin')).toEqual([409, crypto.NOT_READ]);
    expect((await op.query(`SELECT answered_at FROM operational.contact_notes WHERE id = $1`, [lost])).rows[0].answered_at).toBeNull();
    // he is told once, that it was our fault; the note stays, and never uses up one of his five
    const news = async () => (await op.query(`SELECT text FROM operational.notifications WHERE account_id = $1 AND text LIKE '%could not be opened%'`, [man])).rows.length;
    const tell = (id: string) => ask(desk.actions.tell, admin.accountId, {}, { id }, 'admin');
    expect(await tell('x')).toEqual([400, expect.stringContaining('Nothing was sent')]);
    expect((await tell(good))[0], 'one that opens: nothing to tell').toBe(409);
    expect((await tell(lost))[0]).toBeUndefined();
    await vi.waitFor(async () => expect(await news()).toBe(1));
    expect([(await tell(lost))[0], (await list()).lost.map((n) => n.told)]).toEqual([409, [true]]);
    expect(await news()).toBe(1);
    const more: string[] = []; for (let i = 0; i < 5; i++) more.push(await note(man, bad()));
    const write = () => contact.sendNote(man, { topic: 'idea', words: 'SYNTH again', ref: randomUUID() });
    for (let i = 0; i < 4; i++) expect((await write()).ok, `free place ${i + 1}`).toBe(true);
    expect((await write()).ok, 'five he can be answered on is still the most').toBe(false);
    await op.query(`DELETE FROM operational.contact_notes WHERE account_id = $1 AND id <> ALL($2::uuid[])`, [man, [good, lost]]);
    expect([await contact.answerNote(admin.accountId, good.toUpperCase(), 'SYNTH answer'), await contact.answerNote(admin.accountId, good, 'again'), await contact.answerNote(admin.accountId, randomUUID(), 'x')]).toEqual([true, false, false]);
    expect((await contact.myNotes(man)).find((n) => n.id === good)?.answer).toBe('SYNTH answer');

    expect((await fund.enterMoney(admin.accountId, 500, randomUUID())).ok).toBe(true);
    const balance = async () => (await fund.fundDesk(admin)).balance;
    const had = await balance(), id = (await op.query(`INSERT INTO operational.fund_requests (asker_id, what, note_enc) VALUES ($1, 'course', $2) RETURNING id`, [man, bad()])).rows[0].id;
    expect((await fund.fundDesk(admin)).requests.find((r) => r.id === id)?.note).toBe(LOST());
    expect((await (await import('../../src/lib/server/access-log')).accessLogFor(man)).map((l) => l.purpose), 'his log does not say they read it').toEqual(expect.arrayContaining([expect.stringContaining('could not open your note')]));
    expect((await fund.myFund(man)).asks.find((a) => a.id === id)).toMatchObject({ lost: true, open: true });
    await expect(fund.decideFund(admin.accountId, id, { outcome: 'funded', rand: 5, answer: 'x' })).rejects.toBeInstanceOf(crypto.NotReadable);
    const money = await import('../../src/routes/admin/fund/+page.server');
    expect(await ask(money.actions.decide, admin.accountId, {}, { id, outcome: 'funded', rand: '5', answer: 'x' }, 'admin')).toEqual([409, crypto.NOT_READ]);
    expect((await fund.fundDesk(admin)).requests.find((r) => r.id === id)?.lost).toBe(true);
    expect([await balance(), (await op.query(`SELECT outcome FROM operational.fund_requests WHERE id = $1`, [id])).rows[0].outcome]).toEqual([had, null]);
    expect((await ask(money.actions.decide, admin.accountId, {}, { id, outcome: 'declined', rand: '0', answer: 'SYNTH we lost it' }, 'admin'))[0], 'he can still be told no').toBeUndefined();
    expect([await balance(), (await op.query(`SELECT outcome FROM operational.fund_requests WHERE id = $1`, [id])).rows[0].outcome]).toEqual([had, 'declined']);
    await op.query(`DELETE FROM operational.fund_requests WHERE id = $1`, [id]);
    // about a man he named, a no reaches nobody: so nobody can say it on words they could not read, and he is told he can take it back
    const about = (await op.query(`INSERT INTO operational.fund_requests (asker_id, nominee_id, what, note_enc) VALUES ($1, $2, 'course', $3) RETURNING id`, [man, brother, bad()])).rows[0].id;
    await expect(fund.decideFund(admin.accountId, about, { outcome: 'declined', answer: 'x' })).rejects.toBeInstanceOf(crypto.NotReadable);
    expect((await fund.myFund(man)).named.find((a) => a.id === about)).toMatchObject({ lost: true, open: true });
    expect((await fund.myFund(brother)).asks, 'the man he named hears nothing').toEqual([]);
    expect(await fund.takeBackFund(man, about)).toBe(true);
    expect((await fund.enterMoney(admin.accountId, -500, randomUUID())).ok).toBe(true);
  });

  it('the fund says "lost" only of a request that is his, still open, and really does not open', async () => {
    const [asker, named, other] = [await join(), await join(), await join()], made: string[] = [];
    const put = async (who: string, about: string | null, words: string | Buffer | null, outcome: string | null = null) => {
      const id = randomUUID(); made.push(id);
      await op.query(`INSERT INTO operational.fund_requests (id, asker_id, nominee_id, what, note_enc) VALUES ($1, $2, $3, 'course', $4)`, [id, who, about, typeof words === 'string' ? crypto.seal('fund.request.note', id, words) : words]);
      if (outcome) await op.query(`UPDATE operational.fund_requests SET outcome = $2, decided_at = now() WHERE id = $1`, [id, outcome]);
      return id;
    };
    try {
      const decided = await put(asker, null, bad(), 'declined'), funded = await put(asker, named, bad(), 'funded');
      const good = await put(asker, null, 'SYNTH opens'), wordless = await put(asker, named, null), lost = await put(other, null, bad());
      const mine = await fund.myFund(asker), state = (l: { id: string | null; lost: boolean }[]) => Object.fromEntries(l.map((a) => [a.id, a.lost]));
      expect(state(mine.asks), 'for himself: nothing about the brother he named').toEqual({ [decided]: false, [good]: false });
      expect(state(mine.named), 'about a brother: nothing he asked for himself').toEqual({ [funded]: false, [wordless]: false });
      expect((await fund.myFund(named)).asks, 'he hears only of the yes, and no word of whose').toEqual([expect.objectContaining({ id: null, outcome: 'funded', open: false, lost: false })]);
      await fund.fundDesk(admin);
      const { accessLogFor } = await import('../../src/lib/server/access-log');
      const log = async (who: string) => (await accessLogFor(who)).map((l) => l.what).filter((w) => w.startsWith('fund'));
      expect([[...new Set(await log(asker))], await log(other)], 'each man reads only what is true of his own').toEqual([['fund_request'], ['fund_request_lost']]);
      expect((await fund.myFund(other)).asks).toEqual([expect.objectContaining({ id: lost, lost: true, forGood: false })]);
      // a named person wrote down that no key opens it: he is told that, at no view is it counted, and it is said of nothing that opens or is decided
      const { snapshotAndReset } = await import('../../src/lib/server/metrics'), blob = async (id: string) => (await op.query(`SELECT note_enc FROM operational.fund_requests WHERE id = $1`, [id])).rows[0].note_enc as Buffer, had = crypto.LOST_FOR_GOOD.values.length;
      for (const id of [lost, good, decided]) crypto.LOST_FOR_GOOD.values.push({ purpose: 'fund.request.note', sha256: createHash('sha256').update(await blob(id)).digest('hex') } as never);
      try { snapshotAndReset(); expect((await fund.myFund(other)).asks).toEqual([expect.objectContaining({ id: lost, lost: true, forGood: true })]); expect((await fund.myFund(asker)).asks.map((a) => [a.lost, a.forGood])).toEqual([[false, false], [false, false]]); expect(snapshotAndReset().failOpen.field_unreadable ?? 0).toBe(0); } finally { crypto.LOST_FOR_GOOD.values.length = had; }
    } finally { await op.query(`DELETE FROM operational.fund_requests WHERE id = ANY($1)`, [made]); }
  });

  it('a staff phone: a lost address is counted, not marked as sent or gone; the SMS number too', async () => {
    const who = await join('expert'), staff = await import('../../src/lib/server/staff-push'), sms = await import('../../src/lib/server/staff-sms'), hash = randomBytes(32), old = randomUUID();
    const id = (await op.query(`INSERT INTO operational.staff_alert_devices (account_id, endpoint_hash, sub_enc, label, last_token, sent_at, accepted_at, shown_at, opened_at) VALUES ($1, $2, $3, 'Computer', $4, now() - interval '1 hour', now() - interval '1 hour', now() - interval '1 hour', now() - interval '1 hour') RETURNING id`, [who, hash, bad(), old])).rows[0].id;
    counted();
    expect([await staff.pushTo(who, 'SYNTH'), await staff.testDevice(who, id), counted()]).toEqual([false, false, 2]);
    expect((await op.query(`SELECT sent_at, gone_at FROM operational.staff_alert_devices WHERE id = $1`, [id])).rows[0], 'its turn is used, so the next phone is tried; it is not gone').toEqual({ sent_at: expect.any(Date), gone_at: null });
    await staff.recordReceipt(old, 'opened'); // the phone answers an hour late, for the earlier alert
    expect((await staff.devicesOf(who)).map((d) => [d.lost, d.accepted, d.shown, d.opened]), 'nothing says that this one arrived').toEqual([[true, false, false, false]]);
    await op.query(`INSERT INTO operational.staff_alert_phones (account_id, phone_enc) VALUES ($1, $2)`, [who, bad()]);
    vi.stubEnv('SMS_SENDER', 'winsms'); vi.stubEnv('WINSMS_API_KEY', 'synthetic');
    const sent = vi.fn(); vi.stubGlobal('fetch', sent);
    expect([await sms.smsTo(who, 'SYNTH'), sent.mock.calls.length, counted()]).toEqual([false, 0, 1]);
    expect(await sms.phoneState(who), 'never called saved').toBe('lost');
    await op.query(`UPDATE operational.staff_alert_phones SET phone_enc = $2 WHERE account_id = $1`, [who, crypto.seal('staff.alert.phone', who, 'synthetic')]);
    expect([await sms.phoneState(who), await sms.phoneState(man)]).toEqual(['saved', 'none']);
    await op.query(`DELETE FROM operational.staff_alert_devices WHERE id = $1`, [id]); await op.query(`DELETE FROM operational.staff_alert_phones WHERE account_id = $1`, [who]);
  });
});
