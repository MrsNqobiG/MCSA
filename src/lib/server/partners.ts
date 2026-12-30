import { createHash, createHmac, randomBytes } from 'node:crypto';
import cfg from '../../../config/partner-agreement.v0.json';
import list from '../../../config/partners.v0.json';
import { SA_PROVINCES } from '$lib/brotherhood-map.js';
import { env } from './env';
import { getPool } from './db';
import { auditEvent } from './audit';
import { bannedNow } from './bans';
import { EXPERT_LANGUAGES, leadsOut } from './experts';
import { lines, notify } from './notifications';

/**
 * F268 (N123, CP-01, CP-02, CP-03, CP-05) — community partners: a faith leader, a walking group, a coach. An admin sends a link to somebody he already
 * knows; the partner writes his listing, signs how partners work here and reads what to do when a man is not well; an admin checks who he is; then men can read it.
 * A partner has no staff role and reads nothing about any man. The account behind a listing is never shown, not to an admin either. Changing a live listing takes it off until it is checked again.
 */
export const LINK_DAYS = 7, MOST_LINKS = 20, FEWEST = 10, DAYS = 30; // stand-ins, for the operator; FEWEST is decided: cells under 10 are hidden
export const MOST = { name: 80, offer: 400, cost: 80, body: 120, how: 300, note: 500 };
export const AGREEMENT = { version: cfg.version, approved: cfg.approved, cards: cfg.cards }, TRAINING = cfg.training;
const sha = (x: unknown) => createHash('sha256').update(JSON.stringify(x)).digest('hex');
export const AGREED_WORDS = sha([cfg.approved, cfg.cards]), TRAINED_WORDS = sha(cfg.training);
export const KINDS = list.categories.map((c) => c.value), LANGUAGES = EXPERT_LANGUAGES, PROVINCES = SA_PROVINCES;

type Me = { accountId: string; role: string };
export type Status = 'draft' | 'waiting' | 'returned' | 'live' | 'off';
export interface Listing { name: string; kind: string; offer: string; cost: string; province: string; languages: string[]; body: string }
export interface Partner extends Listing { id: string; hasSignIn: boolean; version: number; status: Status; agreed: boolean; trained: boolean; agreedAt: string | null; checkedWho: string; checkedBody: string; note: string; sentAt: string | null; decidedAt: string | null }
export type No = 'forbidden' | 'gone' | 'moved' | 'no_name' | 'too_long' | 'leads_out' | 'not_ready' | 'words_changed' | 'no_check' | 'no_body_check' | 'no_note' | 'too_many' | 'used' | 'over' | 'unknown' | 'staff' | 'banned' | 'already';
type Said = { ok: true } | { ok: false; reason: No };
const no = (reason: No) => ({ ok: false as const, reason }), op = () => getPool('operational');
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const hashOf = (code: string) => createHmac('sha256', env().SESSION_SECRET).update('mcsa-partner-invite:' + code).digest('hex');
const isAdmin = async (me: Me) => me.role === 'admin' && !!(await op().query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'admin' AND deletion_requested_at IS NULL`, [me.accountId])).rowCount;
/** a listing nobody stands behind any more is not shown: he asked for his account to be deleted, or he is banned */
const STANDS = `(p.account_id IS NULL OR EXISTS (SELECT 1 FROM operational.accounts a WHERE a.id = p.account_id AND a.role = 'member' AND a.deletion_requested_at IS NULL AND NOT EXISTS (SELECT 1 FROM operational.bans b WHERE b.account_id = a.id AND b.outcome = 'agreed' AND b.lifted_at IS NULL AND (b.until_at IS NULL OR b.until_at > now()))))`;
/** partner `p` is on the list men read now */
export const LIVE = `p.status = 'live' AND ${STANDS}`;
/** the same, for a lesson `l` a partner wrote himself (pro-lessons.ts) */
export const LISTED = `(l.partner_id IS NULL OR EXISTS (SELECT 1 FROM operational.partners p WHERE p.id = l.partner_id AND ${LIVE}))`;
type Row = Listing & { id: string; account_id: string | null; version: number; status: Status; agreed_wording: string | null; agreed_at: Date | null; trained_wording: string | null; checked_who: string; checked_body: string; note: string; sent_at: Date | null; decided_at: Date | null };
const shape = (r: Row): Partner => ({ id: r.id, hasSignIn: !!r.account_id, name: r.name, kind: r.kind, offer: r.offer, cost: r.cost, province: r.province, languages: r.languages, body: r.body, version: r.version, status: r.status, agreed: r.agreed_wording === AGREED_WORDS, trained: r.trained_wording === TRAINED_WORDS,
  agreedAt: r.agreed_at?.toISOString() ?? null, checkedWho: r.checked_who, checkedBody: r.checked_body, note: r.note, sentAt: r.sent_at?.toISOString() ?? null, decidedAt: r.decided_at?.toISOString() ?? null });
export const complete = (p: Listing) => !!(p.name && p.kind && p.offer && p.cost && p.province && p.languages.length);
const COLS = 'p.id, p.account_id, p.name, p.kind, p.offer, p.cost, p.province, p.languages, p.body, p.version, p.status, p.agreed_wording, p.agreed_at, p.trained_wording, p.checked_who, p.checked_body, p.note, p.sent_at, p.decided_at';

function check(l: Listing): { ok: true; l: Listing } | { ok: false; reason: No } {
  const t = (s: string) => s.replace(/\s+/g, ' ').trim(), c = { name: t(l.name), kind: KINDS.includes(l.kind) ? l.kind : '', offer: l.offer.replace(/\r\n/g, '\n').trim(), cost: t(l.cost), province: PROVINCES.includes(l.province) ? l.province : '', languages: LANGUAGES.filter((x) => l.languages.includes(x)), body: t(l.body) };
  if (!c.name) return no('no_name');
  if (c.name.length > MOST.name || c.offer.length > MOST.offer || c.cost.length > MOST.cost || c.body.length > MOST.body) return no('too_long');
  return [c.name, c.offer, c.cost].some(leadsOut) ? no('leads_out') : { ok: true, l: c }; // the body's number is for the admins only
}

/* ---- the link (N123) ---- */
export async function makeLink(me: Me, name: string): Promise<{ ok: true; code: string } | { ok: false; reason: No }> {
  const n = name.replace(/\s+/g, ' ').trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!n) return no('no_name'); if (n.length > MOST.name) return no('too_long'); if (leadsOut(n)) return no('leads_out');
  if ((await op().query('SELECT count(*)::int AS n FROM operational.partner_invites WHERE outcome IS NULL AND runs_out_at > now()')).rows[0].n >= MOST_LINKS) return no('too_many');
  const code = randomBytes(24).toString('base64url');
  const { id } = (await op().query('INSERT INTO operational.partner_invites (code_hash, name, made_by, runs_out_at) VALUES ($1, $2, $3, now() + make_interval(days => $4)) RETURNING id', [hashOf(code), n, me.accountId, LINK_DAYS])).rows[0];
  await auditEvent(me.accountId, 'partner.invited', { invite: id }); return { ok: true, code }; // never the link
}
export type LinkState = { state: 'open'; name: string } | { state: 'used' | 'over' | 'unknown' };
export async function readLink(code: string): Promise<LinkState> {
  const i = (await op().query('SELECT name, outcome, runs_out_at > now() AS live FROM operational.partner_invites WHERE code_hash = $1', [hashOf(code)])).rows[0];
  return !i ? { state: 'unknown' } : i.outcome === 'used' ? { state: 'used' } : i.outcome || !i.live ? { state: 'over' } : { state: 'open', name: i.name };
}
export async function acceptLink(me: Me, code: string): Promise<Said> {
  if (await bannedNow(me.accountId)) return no('banned');
  const c = await op().connect(), out = async (r: Said) => { await c.query('ROLLBACK'); return r; }; let made: { invite: string; partner: string };
  try {
    await c.query('BEGIN'); const i = (await c.query('SELECT id, name, outcome, partner_id, runs_out_at > now() AS live FROM operational.partner_invites WHERE code_hash = $1 FOR UPDATE', [hashOf(code)])).rows[0];
    if (!i) return await out(no('unknown'));
    // his own second press, or an answer that got lost: the same yes
    if (i.outcome === 'used') return await out((await c.query('SELECT 1 FROM operational.partners WHERE id = $1 AND account_id = $2', [i.partner_id, me.accountId])).rowCount ? { ok: true } : no('used'));
    if (i.outcome || !i.live) return await out(no('over'));
    if (!(await c.query(`SELECT 1 FROM operational.accounts WHERE id = $1 AND role = 'member' AND deletion_requested_at IS NULL FOR UPDATE`, [me.accountId])).rowCount) return await out(no('staff'));
    if ((await c.query('SELECT 1 FROM operational.partners WHERE account_id = $1', [me.accountId])).rowCount) return await out(no('already'));
    const p = (await c.query(`INSERT INTO operational.partners (account_id, name, derived_from) VALUES ($1, $2, 'partner_invite') RETURNING id`, [me.accountId, i.name])).rows[0].id;
    await c.query(`UPDATE operational.partner_invites SET outcome = 'used', ended_at = now(), partner_id = $2 WHERE id = $1`, [i.id, p]); await c.query('COMMIT'); made = { invite: i.id, partner: p };
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
  await auditEvent(me.accountId, 'partner.joined', made); return { ok: true };
}
/** anybody who holds the link can close it: it opens nothing, so this can only make things safer */
export async function wrongPerson(code: string): Promise<boolean> {
  const i = (await op().query(`UPDATE operational.partner_invites SET outcome = 'wrong_person', ended_at = now() WHERE code_hash = $1 AND outcome IS NULL AND runs_out_at > now() RETURNING id`, [hashOf(code)])).rows[0];
  if (i) await auditEvent('system', 'partner.link_wrong_person', { invite: i.id }); return !!i;
}
export async function takeBackLink(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false;
  const ok = !!(await op().query(`UPDATE operational.partner_invites SET outcome = 'taken_back', ended_at = now() WHERE id = $1 AND outcome IS NULL AND runs_out_at > now()`, [id])).rowCount;
  if (ok) await auditEvent(me.accountId, 'partner.link_taken_back', { invite: id }); return ok;
}

/* ---- the partner's own side (N123, CP-03, CP-05) ---- */
/** null: this account is no partner */
export async function mine(accountId: string): Promise<Partner | null> { const r = (await op().query(`SELECT ${COLS} FROM operational.partners p WHERE p.account_id = $1`, [accountId])).rows[0]; return r ? shape(r) : null; }
const MAY_WRITE = `status IN ('draft', 'returned')`;
/** `who`: his own ($1 is his account) or, for an admin, one that an admin typed in ($1 is its id) */
async function save(where: string, key: string, version: number, l: Listing): Promise<Said> {
  const c = check(l); if (!c.ok) return c; const x = c.l;
  const r = await op().query(`UPDATE operational.partners SET name = $3, kind = $4, offer = $5, cost = $6, province = $7, languages = $8, body = $9, version = version + 1, updated_at = now(), checked_who = '', checked_body = '' WHERE ${where} AND version = $2 AND ${MAY_WRITE}`, [key, version, x.name, x.kind, x.offer, x.cost, x.province, x.languages, x.body]);
  return r.rowCount ? { ok: true } : no('moved');
}
export const saveMine = (accountId: string, version: number, l: Listing) => save('account_id = $1', accountId, version, l);
/** CP-03: he signs the words he read. false: they changed while his page was open */
export async function sign(accountId: string, what: 'agreement' | 'training', wording: string): Promise<Said> {
  if (wording !== (what === 'agreement' ? AGREED_WORDS : TRAINED_WORDS)) return no('words_changed');
  const r = what === 'agreement' ? await op().query('UPDATE operational.partners SET agreed_wording = $2, agreed_version = $3, agreed_at = now() WHERE account_id = $1 AND agreed_wording IS DISTINCT FROM $2 RETURNING id', [accountId, wording, cfg.version])
    : await op().query('UPDATE operational.partners SET trained_wording = $2, trained_at = now() WHERE account_id = $1 AND trained_wording IS DISTINCT FROM $2 RETURNING id', [accountId, wording]);
  if (r.rowCount) await auditEvent(accountId, what === 'agreement' ? 'partner.agreed' : 'partner.trained', { partner: r.rows[0].id, version: cfg.version, wording }); else if (!(await mine(accountId))) return no('gone');
  return { ok: true };
}
export async function send(accountId: string, version: number): Promise<Said> {
  const p = await mine(accountId); if (!p) return no('gone'); if (p.version !== version) return no('moved'); if (!complete(p) || !p.agreed || !p.trained) return no('not_ready');
  if (!(await op().query(`UPDATE operational.partners SET status = 'waiting', sent_at = now(), updated_at = now() WHERE account_id = $1 AND version = $2 AND ${MAY_WRITE}`, [accountId, version])).rowCount) return no('moved');
  await auditEvent(accountId, 'partner.sent', { partner: p.id }); return { ok: true };
}
/** he takes it off, or back, to change it. Men stop seeing it, and his lessons, at once */
export async function takeBack(accountId: string): Promise<boolean> {
  const r = await op().query(`UPDATE operational.partners SET status = 'draft', updated_at = now() WHERE account_id = $1 AND status IN ('waiting', 'live') RETURNING id`, [accountId]);
  if (r.rowCount) await auditEvent(accountId, 'partner.taken_back', { partner: r.rows[0].id }); return !!r.rowCount;
}
export interface Opened { what: string; n: number | null }
/** CP-05: how often each was opened in the last 30 days. null: fewer than 10, and never which. Totals only: no man is counted, only presses. */
export async function opened(partnerId: string, whats: string[]): Promise<Opened[]> {
  const by = new Map((await op().query(`SELECT what::text, sum(n)::int AS n FROM operational.partner_opens WHERE partner_id = $1 AND day > current_date - $2::int GROUP BY what`, [partnerId, DAYS])).rows.map((r) => [r.what, r.n as number]));
  return whats.map((what) => ({ what, n: (by.get(what) ?? 0) < FEWEST ? null : by.get(what)! }));
}
/** one more; a page never waits for it or fails because of it. Nothing about who. */
export async function countOpen(partnerId: string, what: string): Promise<void> {
  try { await op().query(`INSERT INTO operational.partner_opens (partner_id, what, day, n) VALUES ($1, $2, current_date, 1) ON CONFLICT (what, day) DO UPDATE SET n = partner_opens.n + 1`, [partnerId, what]); } catch { /* a count is not worth his page */ }
}

/* ---- the admins' side (CP-01, CP-02) ---- */
export interface Link { id: string; name: string; until: string; state: 'open' | 'used' | 'taken_back' | 'wrong_person' | 'over' }
export async function forAdmin(me: Me): Promise<{ partners: Partner[]; links: Link[] }> {
  if (!(await isAdmin(me))) throw new Error('forbidden');
  const [p, i] = await Promise.all([op().query(`SELECT ${COLS} FROM operational.partners p ORDER BY (p.status = 'waiting') DESC, p.sent_at NULLS LAST, lower(p.name) LIMIT 300`), op().query('SELECT id, name, outcome, runs_out_at, runs_out_at > now() AS live FROM operational.partner_invites ORDER BY captured_at DESC LIMIT 50')]);
  return { partners: p.rows.map(shape), links: i.rows.map((r) => ({ id: r.id, name: r.name, until: r.runs_out_at.toISOString(), state: r.outcome ?? (r.live ? 'open' : 'over') })) };
}
export async function one(me: Me, id: string): Promise<Partner | null> { if (!(await isAdmin(me))) throw new Error('forbidden'); if (!UUID.test(id)) return null; const r = (await op().query(`SELECT ${COLS} FROM operational.partners p WHERE p.id = $1`, [id])).rows[0]; return r ? shape(r) : null; }
/** CP-02: a listing an admin types in for a partner who has no sign-in */
export async function typeIn(me: Me, name: string): Promise<{ ok: true; id: string } | { ok: false; reason: No }> {
  if (!(await isAdmin(me))) return no('forbidden'); const c = check({ name, kind: '', offer: '', cost: '', province: '', languages: [], body: '' }); if (!c.ok) return c;
  const { id } = (await op().query(`INSERT INTO operational.partners (name, source) VALUES ($1, 'admin') RETURNING id`, [c.l.name])).rows[0]; await auditEvent(me.accountId, 'partner.typed_in', { partner: id }); return { ok: true, id };
}
export async function saveTyped(me: Me, id: string, version: number, l: Listing): Promise<Said> { if (!(await isAdmin(me))) return no('forbidden'); return UUID.test(id) ? save('id = $1 AND account_id IS NULL', id, version, l) : no('gone'); }
/** an admin took it back to change it: only one without a sign-in, else it is the partner's to change */
export async function reopenTyped(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false; const r = await op().query(`UPDATE operational.partners SET status = 'draft', updated_at = now() WHERE id = $1 AND account_id IS NULL AND status IN ('live', 'off')`, [id]);
  if (r.rowCount) await auditEvent(me.accountId, 'partner.reopened', { partner: id }); return !!r.rowCount;
}
/** CP-01. `agreed`: only for one that was typed in; the admin says the partner read and accepted both */
export async function approve(me: Me, id: string, version: number, how: { who: string; body: string; agreed?: boolean }): Promise<Said> {
  const who = how.who.trim(), body = how.body.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!who) return no('no_check'); if (who.length > MOST.how || body.length > MOST.how) return no('too_long');
  const p = await one(me, id); if (!p) return no('gone'); if (p.version !== version || p.status !== (p.hasSignIn ? 'waiting' : 'draft')) return no('moved'); if (p.body && !body) return no('no_body_check');
  if (!complete(p) || !(p.hasSignIn ? p.agreed && p.trained : how.agreed)) return no('not_ready');
  const r = await op().query(`UPDATE operational.partners p SET status = 'live', checked_who = $3, checked_body = $4, note = '', decided_by = $5, decided_at = now(), updated_at = now(),
      agreed_wording = CASE WHEN account_id IS NULL THEN $6 ELSE agreed_wording END, agreed_version = CASE WHEN account_id IS NULL THEN $7::int ELSE agreed_version END, agreed_at = CASE WHEN account_id IS NULL THEN now() ELSE agreed_at END,
      trained_wording = CASE WHEN account_id IS NULL THEN $8 ELSE trained_wording END, trained_at = CASE WHEN account_id IS NULL THEN now() ELSE trained_at END
    WHERE id = $1 AND version = $2 AND status = CASE WHEN account_id IS NULL THEN 'draft' ELSE 'waiting' END AND ${STANDS} RETURNING account_id`, [id, version, who, body, me.accountId, AGREED_WORDS, cfg.version, TRAINED_WORDS]);
  if (!r.rowCount) return no('moved');
  await op().query('UPDATE operational.pro_lessons SET partner = $2 WHERE partner_id = $1 AND partner <> $2', [id, p.name]); // his lessons carry the name men see now
  await auditEvent(me.accountId, 'partner.approved', { partner: id }); if (r.rows[0].account_id) void notify(r.rows[0].account_id, 'System', lines.partnerLive(), null, 'partner').catch(() => {}); return { ok: true };
}
/** sent back (it waits) or taken off (it is live), always with the reason, which the partner reads. One taken off he can't send again by himself. */
export async function stop(me: Me, id: string, note: string): Promise<Said> {
  const n = note.trim(); if (!(await isAdmin(me))) return no('forbidden'); if (!n) return no('no_note'); if (n.length > MOST.note) return no('too_long'); if (!UUID.test(id)) return no('gone');
  const r = await op().query(`UPDATE operational.partners SET status = CASE status WHEN 'waiting' THEN 'returned' ELSE 'off' END, note = $2, decided_by = $3, decided_at = now(), updated_at = now() WHERE id = $1 AND status IN ('waiting', 'live') RETURNING account_id, status`, [id, n, me.accountId]);
  if (!r.rowCount) return no('moved'); const { account_id, status } = r.rows[0];
  await auditEvent(me.accountId, status === 'off' ? 'partner.taken_off' : 'partner.returned', { partner: id }); if (account_id) void notify(account_id, 'System', status === 'off' ? lines.partnerOff() : lines.partnerBack(), null, 'partner').catch(() => {}); return { ok: true };
}
/** one that was taken off may try again: his listing opens for him with the note */
export async function letBack(me: Me, id: string): Promise<boolean> {
  if (!(await isAdmin(me)) || !UUID.test(id)) return false; const r = await op().query(`UPDATE operational.partners SET status = 'returned', updated_at = now() WHERE id = $1 AND account_id IS NOT NULL AND status = 'off' RETURNING account_id`, [id]);
  if (!r.rowCount) return false; await auditEvent(me.accountId, 'partner.let_back', { partner: id }); void notify(r.rows[0].account_id, 'System', lines.partnerBack(), null, 'partner').catch(() => {}); return true;
}
export const partnersWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM operational.partners p WHERE p.status = 'waiting' AND ${STANDS}`)).rows[0].n;

/* ---- what men read (N121, N122) ---- */
export interface Shown { id: string; name: string; category: string; offer: string; cost: string; languages: string[]; province: string }
/** A to Z, never by payment or by how often it was opened. Never the body, how he was checked, or the account. */
export async function listed(id?: string): Promise<Shown[]> {
  if (id !== undefined && !UUID.test(id)) return [];
  return (await op().query(`SELECT p.id, p.name, p.kind AS category, p.offer, p.cost, p.languages, p.province FROM operational.partners p WHERE ${LIVE} AND ($1::uuid IS NULL OR p.id = $1) ORDER BY lower(p.name), p.id LIMIT 500`, [id ?? null])).rows;
}
/** it was here once: "no longer listed", and never why */
export const wasHere = async (id: string): Promise<boolean> => UUID.test(id) && !!(await op().query('SELECT 1 FROM operational.partners WHERE id = $1 AND decided_at IS NOT NULL', [id])).rowCount;
/** s23 */
export async function partnerExport(accountId: string) {
  const p = (await op().query(`SELECT id, name, kind, offer, cost, province, languages, body, status, agreed_version AS "agreedVersion", agreed_at AS "agreedAt", trained_at AS "trainedAt", sent_at AS "sentAt", checked_who AS "howWeCheckedYou", checked_body AS "howWeCheckedYourBody", note AS "whatWeWroteToYou", captured_at AS at FROM operational.partners WHERE account_id = $1`, [accountId])).rows[0];
  return p ? { ...p, events: (await op().query('SELECT title, starts_at AS "startsAt" FROM operational.events WHERE partner_id = $1 ORDER BY starts_at', [p.id])).rows } : null;
}
