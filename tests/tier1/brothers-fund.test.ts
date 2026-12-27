// F15 (BM-45, BM-46, AD-17): the brother's fund. Real database.
import { describe, it, expect, afterAll } from 'vitest';
import { randomBytes, randomUUID } from 'node:crypto';
import pg from 'pg';

const HAVE_DB = Boolean(process.env.PG_URL_OWNER && process.env.PG_URL_OPERATIONAL);
if (!HAVE_DB) console.error('TIER-1 brothers-fund SKIPPED: database not configured.');
describe.skipIf(!HAVE_DB)("F15: the brother's fund", async () => {
  const owner = new pg.Client({ connectionString: process.env.PG_URL_OWNER });
  if (HAVE_DB) await owner.connect();
  const crews: string[] = [];
  afterAll(async () => { for (const k of crews) await owner.query(`DELETE FROM operational.rooms WHERE id = $1`, [k]); await owner.query('DELETE FROM operational.fund_money'); await owner.end(); });
  const { signUp } = await import('../../src/lib/server/identity');
  const f = await import('../../src/lib/server/brothers-fund');
  const rights = await import('../../src/lib/server/rights');
  const { accessLogFor } = await import('../../src/lib/server/access-log');
  const make = async () => {
    const handle = 'bf_' + randomBytes(5).toString('hex');
    const r = await signUp({ handle, passphrase: 'correct horse battery', role: 'member', acks: [true, true, true], consents: [true, false, false, false] });
    if (!r.ok) throw new Error(r.reason);
    return { id: r.accountId, handle };
  };
  let line: Promise<unknown> = Promise.resolve();
  const man = () => { const next = line.then(make); line = next; return next; };
  const crewOf = async (...men: { id: string }[]) => {
    const id = 'k-' + randomBytes(5).toString('hex'); crews.push(id);
    await owner.query(`INSERT INTO operational.rooms (id, name, description, tier, sensitive) VALUES ($1, 'Test crew', '', 'crew', true)`, [id]);
    await owner.query(`INSERT INTO operational.crews (id, name, theme, language, huddle_time, status, code, charter_version, huddle_weekday, huddle_minute) VALUES ($1, 'Test crew', 'fatherhood', 'English', 'Evening', 'open', upper(translate(substr($1, 3, 8), '01', 'GH')), 't', 0, 960)`, [id]);
    for (const m of men) await owner.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version) VALUES ($1, $2, 't')`, [id, m.id]);
  };
  const empty = () => owner.query('DELETE FROM operational.fund_money');
  const heard = async (id: string) => (await owner.query(`SELECT text FROM operational.notifications WHERE account_id = $1`, [id])).rows.map((r) => r.text);
  const ask = { what: 'ticket' as const, note: 'Payday is far.' };
  const waiting = async (admin: { id: string }, handle: string) => (await f.fundDesk({ accountId: admin.id, role: 'admin' })).requests.find((r) => r.from === handle);

  it('closed while empty; one request at a time; encrypted; the admin reads it and the man can see that he did', async () => {
    await empty();
    const a = await man(), admin = await man(), ref = randomUUID();
    expect(await f.askFund(a.id, ask)).toEqual({ ok: false, reason: 'empty_fund' });
    expect(await f.enterMoney(admin.id, -1, randomUUID())).toEqual({ ok: false, reason: 'below_zero' });
    expect(await f.enterMoney(admin.id, 500, ref)).toEqual({ ok: true, balance: 500 });
    // the same entry sent again after a lost answer counts once; another amount from the same page is refused
    expect(await f.enterMoney(admin.id, 500, ref)).toEqual({ ok: true, balance: 500 });
    expect(await f.enterMoney(admin.id, 600, ref)).toEqual({ ok: false, reason: 'already', rand: 500 });
    const two = await Promise.all([f.askFund(a.id, ask), f.askFund(a.id, ask)]);
    expect(two.filter((r) => r.ok)).toHaveLength(1);
    const raw = (await owner.query('SELECT note_enc FROM operational.fund_requests WHERE asker_id = $1', [a.id])).rows;
    expect(raw).toHaveLength(1);
    expect(raw[0].note_enc.toString('latin1')).not.toContain('Payday');
    const r = (await waiting(admin, a.handle))!;
    expect(r).toMatchObject({ named: null, what: 'ticket', note: 'Payday is far.' });
    expect((await accessLogFor(a.id)).map((l) => l.what)).toContain('fund_request');
    // more than there is: nothing changes. A yes takes the cost once, however often it is pressed
    expect(await f.decideFund(admin.id, r.id, { outcome: 'funded', rand: 501, answer: 'x' })).toEqual({ ok: false, reason: 'not_enough' });
    const yes = await Promise.all([1, 2].map(() => f.decideFund(admin.id, r.id, { outcome: 'funded', rand: 300, answer: 'The ticket is yours.' })));
    expect(yes.filter((x) => x.ok)).toHaveLength(1);
    expect((await f.fundDesk({ accountId: admin.id, role: 'admin' })).balance).toBe(200);
    expect((await f.myFund(a.id)).asks[0]).toMatchObject({ outcome: 'funded', answer: 'The ticket is yours.', open: false });
    await expect.poll(() => heard(a.id)).toEqual(["The brother's fund has news for you."]);
    expect(await f.takeBackFund(a.id, r.id)).toBe(false); // decided: too late
    expect((await f.askFund(a.id, ask)).ok).toBe(true); // and he may ask again
    // his account goes: the request goes, the balance stays right
    await owner.query('DELETE FROM operational.accounts WHERE id = $1', [a.id]);
    expect((await f.fundDesk({ accountId: admin.id, role: 'admin' })).balance).toBe(200);
  });

  it('naming a brother: a crew mate only; he hears of a yes, never of a no, and never who named him', async () => {
    await empty();
    const a = await man(), b = await man(), c = await man(), stranger = await man(), admin = await man();
    await crewOf(a, b, c);
    await f.enterMoney(admin.id, 1000, randomUUID());
    expect(await f.askFund(a.id, { ...ask, brother: stranger.handle })).toEqual({ ok: false, reason: 'not_allowed' });
    expect(await f.askFund(a.id, { ...ask, brother: a.handle })).toEqual({ ok: false, reason: 'not_allowed' });
    expect((await f.askFund(a.id, { ...ask, brother: b.handle })).ok).toBe(true);
    expect(await f.askFund(a.id, { ...ask, brother: b.handle })).toEqual({ ok: false, reason: 'already_asked' });
    const seenByB = async () => JSON.stringify([await f.myFund(b.id), await f.fundExport(b.id), await accessLogFor(b.id), await heard(b.id)]);
    const no = (await waiting(admin, a.handle))!;
    expect(no.named).toBe(b.handle);
    expect(await seenByB()).not.toMatch(/ticket|fund_request|Payday/);
    expect(await f.decideFund(admin.id, no.id, { outcome: 'declined', answer: 'Not this month.' })).toEqual({ ok: true });
    expect((await owner.query('SELECT answer_enc FROM operational.fund_requests WHERE id = $1', [no.id])).rows[0].answer_enc).toBeNull(); // nobody would read it
    expect(await seenByB()).not.toMatch(/ticket|fund|Not this month/);
    expect((await f.askFund(a.id, { ...ask, brother: b.handle })).ok).toBe(true);
    await f.decideFund(admin.id, (await waiting(admin, a.handle))!.id, { outcome: 'funded', rand: 100, answer: 'A ticket is waiting for you.' });
    await expect.poll(() => heard(b.id)).toEqual(["The brother's fund has news for you."]);
    expect((await f.myFund(b.id)).asks[0]).toMatchObject({ outcome: 'funded', answer: 'A ticket is waiting for you.' });
    expect(await seenByB()).not.toMatch(new RegExp(`${a.handle}|Payday`));
    // the man who named him learns only that staff looked, not how it ended
    expect(await heard(a.id)).toEqual([]);
    expect((await f.myFund(a.id)).named.every((n) => !n.open && !('outcome' in n))).toBe(true);
    // his whole file: the yes, nothing of the other man's, no reference that would match the other man's page
    const file = JSON.stringify(await rights.exportData(b.id));
    expect(file).toContain('A ticket is waiting for you.');
    expect(file).not.toMatch(new RegExp(`${no.id}|Payday`));
    expect((await rights.exportData(b.id)).brothersFund).toEqual([{ for: 'you', what: 'ticket', outcome: 'funded', answer: 'A ticket is waiting for you.' }]);
    expect((await f.myFund(b.id)).asks[0].id).toBeNull();
    // his own take-back works only on his own, and only while open
    await f.askFund(c.id, ask);
    const own = (await f.myFund(c.id)).asks[0];
    expect(await f.takeBackFund(a.id, own.id!)).toBe(false);
    expect(await f.takeBackFund(c.id, own.id!)).toBe(true);
    expect((await f.myFund(c.id)).asks).toEqual([]);
  });

  it('three brothers waiting at most, also when he taps for four at once; a no to a man who asked needs words', async () => {
    await empty();
    const a = await man(), admin = await man(), mates = [await man(), await man(), await man(), await man()];
    await crewOf(a, ...mates);
    await f.enterMoney(admin.id, 100, randomUUID());
    const r = await Promise.all(mates.map((m) => f.askFund(a.id, { ...ask, brother: m.handle })));
    expect(r.filter((x) => x.ok)).toHaveLength(3);
    expect(r.find((x) => !x.ok)).toEqual({ ok: false, reason: 'too_many' });
    await f.askFund(a.id, ask);
    const own = (await f.myFund(a.id)).asks[0].id!;
    expect(await f.decideFund(admin.id, own, { outcome: 'declined', answer: ' ' })).toEqual({ ok: false, reason: 'needs_words' });
    // two admins, two men, more than there is between them: one yes only
    const desk = (await f.fundDesk({ accountId: admin.id, role: 'admin' })).requests.filter((x) => x.from === a.handle).slice(0, 2);
    const both = await Promise.all(desk.map((x) => f.decideFund(admin.id, x.id, { outcome: 'funded', rand: 60, answer: 'Yes.' })));
    expect(both.filter((x) => x.ok)).toHaveLength(1);
    expect((await f.fundDesk({ accountId: admin.id, role: 'admin' })).balance).toBe(40);
  });

  it('the money is written down once for each entry, all of it can be given, and his file says what is known so far', async () => {
    await empty();
    const a = await man(), b = await man(), admin = await man(), ref = randomUUID();
    await crewOf(a, b);
    const logged = async (t: string) => (await owner.query(`SELECT meta AS payload FROM audit.log WHERE actor = $1 AND event_type = $2`, [admin.id, t])).rows.map((r) => r.payload);
    for (let i = 0; i < 2; i++) expect(await f.enterMoney(admin.id, 40, ref)).toEqual({ ok: true, balance: 40 });
    expect(await logged('fund.money')).toEqual([{ rand: 40 }]);
    expect((await f.fundDesk({ accountId: admin.id, role: 'admin' })).entries).toEqual([{ rand: 40, at: expect.stringMatching(/^\d{4}-.*Z$/) }]);
    await f.askFund(a.id, { what: 'ticket', note: '' });
    await f.askFund(a.id, { ...ask, brother: b.handle });
    expect(await f.fundExport(a.id)).toEqual([
      { for: 'you', what: 'ticket', note: null, askedAt: expect.any(Date), outcome: null, answer: null },
      { for: b.handle, what: 'ticket', note: 'Payday is far.', askedAt: expect.any(Date), staffHaveLooked: false }
    ]);
    expect(await f.fundExport(b.id), 'nothing about a request nobody has said yes to').toEqual([]);
    const named = (await f.fundDesk({ accountId: admin.id, role: 'admin' })).requests.find((r) => r.from === a.handle && r.named)!;
    expect(await f.decideFund(admin.id, named.id, { outcome: 'declined', answer: '' }), 'a no to a named man needs no words').toEqual({ ok: true });
    expect((await f.fundExport(a.id))[1]).toMatchObject({ staffHaveLooked: true });
    const own = (await f.myFund(a.id)).asks[0].id!;
    expect(await f.decideFund(admin.id, own, { outcome: 'funded', rand: 40, answer: 'Yes.' }), 'the whole balance can be given').toEqual({ ok: true });
    expect((await f.fundDesk({ accountId: admin.id, role: 'admin' })).balance).toBe(0);
  });

  it('the man who named him deletes his account: the yes stays with the man it is for, with nothing of the other man left', async () => {
    await empty();
    const a = await man(), b = await man(), admin = await man();
    await crewOf(a, b);
    await f.enterMoney(admin.id, 100, randomUUID());
    await f.askFund(a.id, { ...ask, brother: b.handle });
    await f.decideFund(admin.id, (await waiting(admin, a.handle))!.id, { outcome: 'funded', rand: 50, answer: 'Collect it at the door.' });
    await owner.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '90 days' WHERE id = $1`, [a.id]);
    expect((await rights.purgeDueDeletions()).purged).toContain(a.id);
    expect((await f.myFund(b.id)).asks[0]).toMatchObject({ outcome: 'funded', answer: 'Collect it at the door.' });
    expect((await owner.query('SELECT note_enc, nominee_id FROM operational.fund_requests WHERE asker_id = $1', [b.id])).rows).toEqual([{ note_enc: null, nominee_id: null }]);
  });
});
