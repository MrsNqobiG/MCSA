import { beforeAll, describe, expect, it } from 'vitest';
import pg from 'pg';
import { randomBytes } from 'node:crypto';
import cfg from '../../config/partner-agreement.v0.json';

/**
 * F268 (N123, CP-01, CP-02, CP-03, CP-05). Written first. Real database.
 * The rule: nobody is listed before an admin wrote how he checked him; the partner signed and read the training; the account behind a listing is told to nobody;
 * and a partner learns nothing about any man, not even that fewer than ten opened his listing.
 */
const HAVE_DB = Boolean(process.env.PG_URL_OPERATIONAL && process.env.PG_URL_AUDIT && process.env.PG_URL_OWNER);
if (!HAVE_DB) console.error('TIER-1 partners SKIPPED: databases not configured. Not closable on a skip.');

it('the words can only change with a new version, new hashes and a line that says what changed; they are not called approved', async () => {
  const p = await import('../../src/lib/server/partners');
  expect(p.AGREED_WORDS, 'the agreement changed: raise version, set wording, add a line to changed').toBe(cfg.wording); expect(p.TRAINED_WORDS, 'the training changed: set trainingWording').toBe(cfg.trainingWording); expect(cfg.approved).toBe(false);
  for (let v = 2; v <= cfg.version; v++) expect((cfg.changed as Record<string, string>)[String(v)]?.length ?? 0).toBeGreaterThan(10);
});

describe.skipIf(!HAVE_DB)('community partners', () => {
  let P: typeof import('../../src/lib/server/partners'), L: typeof import('../../src/lib/server/pro-lessons'), db: pg.Client;
  type Me = { accountId: string; role: string; h: string }; let a: Me, b: Me;
  const one = async (role = 'member'): Promise<Me> => { const h = `cp_${randomBytes(5).toString('hex')}`; return { h, role, accountId: (await db.query(`INSERT INTO operational.accounts (handle, role, pass_hash, expert_status) VALUES ($1, $2, 'x', $3) RETURNING id`, [h, role, role === 'expert' ? 'verified' : 'none'])).rows[0].id }; };
  const words = (x = {}) => ({ name: 'Made-up walking group', kind: 'fitness', offer: 'We walk on Saturdays at eight.', cost: 'Free', province: 'Gauteng', languages: ['English', 'isiZulu'], body: '', ...x });
  const link = async () => { const r = await P.makeLink(a, 'Made-up walking group'); if (!r.ok) throw new Error(r.reason); return r.code; };
  const joined = async () => { const m = await one(); expect(await P.acceptLink(m, await link())).toEqual({ ok: true }); return m; };
  const sent = async (x = {}) => { const m = await joined(); expect(await P.saveMine(m.accountId, 1, words(x))).toEqual({ ok: true }); for (const [k, w] of [['agreement', P.AGREED_WORDS], ['training', P.TRAINED_WORDS]] as const) expect(await P.sign(m.accountId, k, w)).toEqual({ ok: true }); expect(await P.send(m.accountId, 2)).toEqual({ ok: true }); return { m, id: (await P.mine(m.accountId))!.id }; };
  const live = async (x = {}) => { const r = await sent(x); expect(await P.approve(a, r.id, 2, { who: 'I met him at his church.', body: 'I called them.' })).toEqual({ ok: true }); return r; };
  const events = async (t: string, who: string) => (await db.query('SELECT meta FROM audit.log WHERE event_type = $1 AND actor = $2', [t, who])).rows.map((r) => r.meta);
  beforeAll(async () => {
    [P, L] = await Promise.all([import('../../src/lib/server/partners'), import('../../src/lib/server/pro-lessons')]); db = new pg.Client({ connectionString: process.env.PG_URL_OWNER }); await db.connect(); [a, b] = [await one('admin'), await one('admin')];
    await db.query(`UPDATE operational.partner_invites SET outcome = 'taken_back', ended_at = now() WHERE outcome IS NULL`);
    return async () => { await db.query(`DELETE FROM operational.accounts WHERE handle LIKE 'cp\\_%'`); await db.query(`DELETE FROM operational.partners WHERE name LIKE 'Made-up%'`); await db.end(); };
  });

  it('the whole way: a link, the listing, the signature, the training, an admin who says how he checked; then men read it, and nothing about the account or the check', async () => {
    const { m, id } = await sent({ body: 'Made-up church council' }); expect(await P.listed(id)).toEqual([]); expect((await P.forAdmin(b)).partners[0].status).toBe('waiting');
    expect(await P.approve(a, id, 2, { who: ' ', body: 'x' })).toEqual({ ok: false, reason: 'no_check' }); expect(await P.approve(a, id, 2, { who: 'I met him.', body: '' })).toEqual({ ok: false, reason: 'no_body_check' });
    expect(await P.approve(a, id, 1, { who: 'I met him.', body: 'I called.' })).toEqual({ ok: false, reason: 'moved' }); // not the words he read
    expect(await P.approve(a, id, 2, { who: 'I met him.', body: 'I called.' })).toEqual({ ok: true });
    const [seen] = await P.listed(id); expect(Object.keys(seen).sort()).toEqual(['category', 'cost', 'id', 'languages', 'name', 'offer', 'province']); expect(JSON.stringify(await P.forAdmin(a))).not.toMatch(new RegExp(`${m.h}|${m.accountId}`));
    const n = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await n.listNotifications(m.accountId)).map((x) => x.href)).toEqual(['/partner']);
    expect(await events('partner.approved', a.accountId)).toContainEqual({ partner: id });
  });

  it('only an admin makes links, checks, sends back or takes off', async () => {
    const { m, id } = await sent(); const pro = await one('expert'), mod = await one('moderator'), was = { accountId: m.accountId, role: 'admin' }; // a role in the session that the account doesn't have
    for (const x of [m, pro, mod, was]) { expect(await P.makeLink(x, 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await P.approve(x, id, 2, { who: 'x', body: '' })).toEqual({ ok: false, reason: 'forbidden' }); expect(await P.stop(x, id, 'x')).toEqual({ ok: false, reason: 'forbidden' }); expect(await P.typeIn(x, 'x')).toEqual({ ok: false, reason: 'forbidden' }); await expect(P.forAdmin(x)).rejects.toThrow('forbidden'); await expect(P.one(x, id)).rejects.toThrow('forbidden'); }
    expect((await P.mine(m.accountId))!.status).toBe('waiting');
  });

  it('a link works once, for one man, and not when it ran out, was taken back or went to the wrong person; staff and a second listing are refused', async () => {
    const code = await link(), [x, y] = [await one(), await one()]; expect((await Promise.all([P.acceptLink(x, code), P.acceptLink(y, code)])).filter((r) => r.ok)).toHaveLength(1);
    const him = (await P.mine(x.accountId)) ? x : y, other = him === x ? y : x; expect(await P.acceptLink(him, code)).toEqual({ ok: true }); expect(await P.acceptLink(other, code)).toEqual({ ok: false, reason: 'used' }); expect(await P.acceptLink(him, await link())).toEqual({ ok: false, reason: 'already' });
    expect((await db.query('SELECT count(*)::int AS n FROM operational.partners WHERE account_id = ANY($1)', [[x.accountId, y.accountId]])).rows[0].n).toBe(1);
    const late = await link(); await db.query(`UPDATE operational.partner_invites SET runs_out_at = now() - interval '1 minute' WHERE captured_at = (SELECT max(captured_at) FROM operational.partner_invites)`); expect(await P.acceptLink(other, late)).toEqual({ ok: false, reason: 'over' }); expect(await P.readLink(late)).toEqual({ state: 'over' });
    const wrong = await link(); expect(await P.wrongPerson(wrong)).toBe(true); expect(await P.acceptLink(other, wrong)).toEqual({ ok: false, reason: 'over' });
    const back = await link(), id = (await P.forAdmin(a)).links[0].id; expect(await P.takeBackLink(other, id)).toBe(false); expect(await P.takeBackLink(b, id)).toBe(true); expect(await P.acceptLink(other, back)).toEqual({ ok: false, reason: 'over' });
    expect(await P.acceptLink(await one('expert'), await link())).toEqual({ ok: false, reason: 'staff' }); expect(await P.acceptLink(other, 'x')).toEqual({ ok: false, reason: 'unknown' });
    expect(JSON.stringify((await db.query('SELECT * FROM operational.partner_invites')).rows)).not.toContain(code); expect(JSON.stringify(await events('partner.invited', a.accountId))).not.toContain(code);
  });

  it('he can\'t send it without his listing, his signature and the training, or by a signature under other words', async () => {
    const m = await joined(); expect(await P.send(m.accountId, 1)).toEqual({ ok: false, reason: 'not_ready' }); await P.saveMine(m.accountId, 1, words()); expect(await P.send(m.accountId, 2)).toEqual({ ok: false, reason: 'not_ready' });
    expect(await P.sign(m.accountId, 'agreement', 'a'.repeat(64))).toEqual({ ok: false, reason: 'words_changed' }); expect(await P.sign(m.accountId, 'agreement', P.AGREED_WORDS)).toEqual({ ok: true }); expect(await P.send(m.accountId, 2)).toEqual({ ok: false, reason: 'not_ready' });
    await P.sign(m.accountId, 'training', P.TRAINED_WORDS); await P.sign(m.accountId, 'training', P.TRAINED_WORDS); expect(await events('partner.trained', m.accountId)).toHaveLength(1); expect(await P.send(m.accountId, 1)).toEqual({ ok: false, reason: 'moved' }); expect(await P.send(m.accountId, 2)).toEqual({ ok: true });
    const id = (await P.mine(m.accountId))!.id; await expect(db.query(`UPDATE operational.partners SET status = 'live' WHERE id = $1`, [id])).rejects.toThrow('check constraint'); // not even by hand
  });

  it('bad words, unknown picks and an old tab change nothing', async () => {
    const m = await joined(); for (const [x, reason] of [[{ name: ' ' }, 'no_name'], [{ offer: 'x'.repeat(401) }, 'too_long'], [{ offer: 'Find us on WhatsApp' }, 'leads_out'], [{ cost: 'pay at pay.co.za' }, 'leads_out']] as const) expect(await P.saveMine(m.accountId, 1, words(x))).toEqual({ ok: false, reason });
    expect(await P.saveMine(m.accountId, 1, words({ kind: 'clinic', province: 'Mars', languages: ['English', 'Klingon'] }))).toEqual({ ok: true }); expect(await P.mine(m.accountId)).toMatchObject({ kind: '', province: '', languages: ['English'] }); expect(await P.saveMine(m.accountId, 1, words())).toEqual({ ok: false, reason: 'moved' });
  });

  it('changing a live one takes it off until it is checked again; an admin takes one off with the reason, and only an admin lets him send again', async () => {
    const { m, id } = await live(); expect(await P.saveMine(m.accountId, 2, words())).toEqual({ ok: false, reason: 'moved' }); expect(await P.takeBack(m.accountId)).toBe(true); expect(await P.listed(id)).toEqual([]); expect(await P.wasHere(id)).toBe(true);
    expect(await P.saveMine(m.accountId, 2, words({ cost: 'R20' }))).toEqual({ ok: true }); expect(await P.mine(m.accountId)).toMatchObject({ checkedWho: '' }); expect(await P.send(m.accountId, 3)).toEqual({ ok: true }); expect(await P.approve(b, id, 3, { who: 'I know him.', body: '' })).toEqual({ ok: true });
    expect(await P.stop(b, id, ' ')).toEqual({ ok: false, reason: 'no_note' }); expect(await P.stop(b, id, 'He told a man to stop his medicine.')).toEqual({ ok: true }); expect(await P.listed(id)).toEqual([]);
    expect(await P.mine(m.accountId)).toMatchObject({ status: 'off', note: 'He told a man to stop his medicine.' }); expect(await P.saveMine(m.accountId, 3, words())).toEqual({ ok: false, reason: 'moved' }); expect(await P.send(m.accountId, 3)).toEqual({ ok: false, reason: 'moved' }); expect(await P.takeBack(m.accountId)).toBe(false);
    expect(await P.letBack(m, id)).toBe(false); expect(await P.letBack(a, id)).toBe(true); expect(await P.saveMine(m.accountId, 3, words())).toEqual({ ok: true });
  });

  it('one an admin types in has no sign-in and needs his word that the partner agreed; nobody can type in one that is a partner\'s own', async () => {
    const r = await P.typeIn(a, 'Made-up coaching'); if (!r.ok) throw new Error(r.reason); expect(await P.approve(a, r.id, 1, { who: 'x', body: '', agreed: true })).toEqual({ ok: false, reason: 'not_ready' }); expect(await P.saveTyped(b, r.id, 1, words({ name: 'Made-up coaching' }))).toEqual({ ok: true });
    expect(await P.approve(a, r.id, 2, { who: 'We met.', body: '' })).toEqual({ ok: false, reason: 'not_ready' }); expect(await P.approve(a, r.id, 2, { who: 'We met.', body: '', agreed: true })).toEqual({ ok: true }); expect(await P.listed(r.id)).toHaveLength(1);
    expect(await P.reopenTyped(a, r.id)).toBe(true); expect(await P.listed(r.id)).toEqual([]); const his = await sent(); expect(await P.saveTyped(a, his.id, 2, words())).toEqual({ ok: false, reason: 'moved' }); expect(await P.reopenTyped(a, his.id)).toBe(false);
  });

  it('totals only: fewer than ten is never told as a number, and what was opened is kept with no man', async () => {
    const { id } = await live(); expect(await P.opened(id, [id])).toEqual([{ what: id, n: null }]); for (let i = 0; i < 9; i++) await P.countOpen(id, id); expect(await P.opened(id, [id])).toEqual([{ what: id, n: null }]);
    await Promise.all([P.countOpen(id, id), P.countOpen(id, id)]); expect(await P.opened(id, [id])).toEqual([{ what: id, n: 11 }]); await db.query(`UPDATE operational.partner_opens SET day = current_date - 30 WHERE what = $1`, [id]); expect(await P.opened(id, [id])).toEqual([{ what: id, n: null }]);
    expect((await db.query(`SELECT column_name FROM information_schema.columns WHERE table_schema = 'operational' AND table_name = 'partner_opens'`)).rows.map((r) => r.column_name)).not.toContain('account_id'); await P.countOpen('00000000-0000-0000-0000-000000000000', id); // no such partner: the page goes on
  });

  it('his own lessons: only while he is listed, only his to change, looked at by a professional and an admin, and gone from the men\'s page with his listing', async () => {
    const { m, id } = await live(), me = { accountId: m.accountId, role: 'partner' }, pro = await one('expert'), other = await live(); const w = { title: 'Walk first', body: 'Walk with him.', sources: 'My own words', goals: [], sensitive: false };
    const n = await L.newLesson(me, 'Walk first'); if (!n.ok) throw new Error(n.reason); for (const x of [a, { ...other.m, role: 'partner' }]) expect(await L.saveLesson(x, n.id, 1, w)).toEqual({ ok: false, reason: 'moved' }); expect(await L.lesson({ ...other.m, role: 'partner' }, n.id)).toBeNull(); await expect(L.newLesson(m, 'x')).rejects.toThrow('forbidden');
    expect(await L.lesson(a, n.id), 'his draft is his own').toBeNull(); expect((await L.forAdmin(a)).partners.map((x) => x.id)).not.toContain(n.id); expect(await L.lesson(me, n.id)).toMatchObject({ mine: true, typed: false });
    expect(await L.saveLesson(me, n.id, 1, w, true)).toEqual({ ok: true }); expect(await L.look(pro, n.id, 2, true, '')).toEqual({ ok: true }); expect(await L.look(a, n.id, 2, true, '')).toEqual({ ok: true }); expect(await L.liveLessons(n.id)).toMatchObject([{ by: 'Made-up walking group', partner: true, partnerId: id }]);
    const no = await import('../../src/lib/server/notifications'); await expect.poll(async () => (await no.listNotifications(m.accountId)).filter((x) => x.href === `/partner/lessons/${n.id}`).length).toBe(2);
    await P.stop(a, id, 'We look into something.'); expect(await L.liveLessons(n.id)).toEqual([]); expect(await L.partnerLessons(id)).toEqual([]); expect(await L.partnerLessons(id, true)).toHaveLength(1); expect(await L.newLesson(me, 'Another')).toEqual({ ok: false, reason: 'not_listed' });
  });

  it('a banned man, or one who asked for his account to go, is not listed; his copy has it; and deleting his account deletes the listing, the lessons and the counts', async () => {
    const { m, id } = await live(); await P.countOpen(id, id); const n = await L.newLesson({ accountId: m.accountId, role: 'partner' }, 'Mine'); expect(n.ok).toBe(true); const R = await import('../../src/lib/server/rights');
    expect((await R.exportData(m.accountId)).communityPartner).toMatchObject({ name: 'Made-up walking group', howWeCheckedYou: 'I met him at his church.' });
    await db.query(`UPDATE operational.accounts SET deletion_requested_at = now() - interval '400 days' WHERE id = $1`, [m.accountId]); expect(await P.listed(id)).toEqual([]); expect((await R.purgeDueDeletions()).purged).toContain(m.accountId);
    for (const t of ['partners WHERE id', 'pro_lessons WHERE partner_id', 'partner_opens WHERE partner_id']) expect((await db.query(`SELECT count(*)::int AS n FROM operational.${t} = $1`, [id])).rows[0].n, t).toBe(0);
    const x = await live(); await db.query(`INSERT INTO operational.bans (account_id, reason, staff_note, outcome, asked_by, decided_by, decided_at) VALUES ($1, 'other', 'x', 'agreed', $2, $3, now())`, [x.m.accountId, a.accountId, b.accountId]); expect(await P.listed(x.id)).toEqual([]);
  });
});
