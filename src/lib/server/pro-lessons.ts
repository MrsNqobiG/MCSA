import type pg from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { leadsOut } from './experts';
import { blanksOk } from '../goal-blanks';
import { lines, notify } from './notifications';
import { LISTED, mine as partnerOf } from './partners';

/**
 * F245 (PR-36, N120, PR-37, AD-10) — a professional writes a lesson, another one looks at it, an admin publishes it, and men can read it.
 * Each yes is for the version that was read: the words can't change under it. A sensitive one can't be published: a clinician must look first,
 * and there is no clinician sign-off in the app yet. No AI anywhere, and nothing about any man.
 * F263: either reader can mark it sensitive and nobody takes that mark off; a live one can be taken down by an admin at once; every number in it is looked at.
 * F251 (CP-04): for a community partner with no sign-in an admin types his lesson in, and any admin may change it. A professional still looks at it.
 * F268: a partner who signs in writes his own (`partner_id`); only he changes it, and men read it only while his listing is live.
 */
type Me = { accountId: string; role: string };
export const MOST = { title: 80, body: 6000, sources: 1500, goal: 120, goals: 3, partner: 80, note: 1000, lessons: 50 };
export type Status = 'draft' | 'waiting' | 'returned' | 'approved' | 'live';
export interface Words { title: string; body: string; sources: string; goals: string[]; sensitive: boolean }
export interface Lesson extends Words { id: string; marked: boolean; numbers: string[]; author: string; partner: string | null; typed: boolean; mine: boolean; status: Status; version: number; at: string; looks: { who: string | null; as: string; said: string; note: string; version: number; at: string }[] }
export type No = 'gone' | 'moved' | 'no_title' | 'no_partner' | 'too_long' | 'bad_blank' | 'leads_out' | 'too_many' | 'no_words' | 'no_sources' | 'yours' | 'no_note' | 'sensitive' | 'numbers' | 'no_down_note' | 'not_listed';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, op = () => getPool('operational');
const must = (me: Me, ...roles: string[]) => { if (!roles.includes(me.role)) throw new Error('forbidden'); };
/** an author who is checked and staying: only his lessons are read, looked at or published. A partner's lesson doesn't hang on the admin who typed it. */
const GOOD = `((l.partner IS NOT NULL AND ${LISTED}) OR (a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL))`;
/** who may write in it ($2 is the one asking): its author, or any admin for a partner's */
const hold = (me: Me) => (me.role === 'admin' ? '(l.partner IS NOT NULL AND l.partner_id IS NULL AND $2::uuid IS NOT NULL)' : me.role === 'partner' ? '(l.partner_id = (SELECT id FROM operational.partners WHERE account_id = $2))' : '(l.author_id = $2 AND l.partner IS NULL)');
const COLS = `l.id, l.title, l.body, l.sources, l.goals, l.sensitive, l.marked_by_reader, l.status, l.version, l.updated_at, l.author_id::text AS author_id, l.partner, l.partner_id::text AS partner_id, a.handle`;
type Row = Words & { id: string; status: Status; version: number; updated_at: Date; author_id: string | null; partner: string | null; partner_id: string | null; handle: string; marked_by_reader: boolean };
const shape = (r: Row, me: Me, looks: Lesson['looks'] = []): Lesson => ({ id: r.id, title: r.title, body: r.body, sources: r.sources, goals: r.goals, sensitive: r.sensitive, marked: r.marked_by_reader, numbers: numbersIn(r), author: r.partner ?? r.handle, partner: r.partner, typed: !!r.partner && !r.partner_id, mine: r.partner_id ? me.role === 'partner' : r.partner ? me.role === 'admin' : r.author_id === me.accountId, status: r.status, version: r.version, at: r.updated_at.toISOString(), looks });

/** Every number of three digits or more in his words and his sources, as it stands there: a short emergency number is not caught by leadsOut, and a year is fine,
 *  so a person looks at each. Numbers written as words are not found. */
export function numbersIn(w: Words): string[] {
  const all = [w.title, w.body, w.sources, ...w.goals].join('\n').match(/\p{Nd}(?:[ \t\u00a0().*#/-]{0,2}\p{Nd})*/gu) ?? [];
  return [...new Set(all.filter((n) => (n.match(/\p{Nd}/gu) ?? []).length > 2))];
}
export function check(w: Words): { ok: true; words: Words } | { ok: false; reason: No } {
  const words = { title: w.title.trim(), body: w.body.replace(/\r\n/g, '\n').trim(), sources: w.sources.replace(/\r\n/g, '\n').trim(), goals: w.goals.map((g) => g.trim()).filter(Boolean), sensitive: w.sensitive };
  if (!words.title) return { ok: false, reason: 'no_title' };
  if (words.title.length > MOST.title || words.body.length > MOST.body || words.sources.length > MOST.sources || words.goals.length > MOST.goals || words.goals.some((g) => g.length > MOST.goal)) return { ok: false, reason: 'too_long' };
  // a source may name a web page; it is shown as plain words, never as a link
  if (!words.goals.every(blanksOk)) return { ok: false, reason: 'bad_blank' };
  return [words.title, words.body, ...words.goals].some(leadsOut) ? { ok: false, reason: 'leads_out' } : { ok: true, words };
}
async function inOne<T>(job: (c: pg.PoolClient) => Promise<T>): Promise<T> {
  const c = await op().connect();
  try { await c.query('BEGIN'); const r = await job(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}

export const STAFF_LESSONS = 50;
/** F507: each list is read by itself, so a long one never pushes another off the page */
const listOf = async (me: Me, where: string, order: string, most: number, ...v: unknown[]) => (await op().query(`SELECT ${COLS} FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE ${where} ORDER BY l.updated_at ${order}, l.id LIMIT $1`, [most, ...v])).rows.map((r) => shape(r, me));
/** PR-36: his own, newest first, and the ones of others that wait for a second look (any checked professional but the author), longest waiting first. */
export async function lessonsFor(me: Me, most = STAFF_LESSONS): Promise<{ mine: Lesson[]; toLook: Lesson[] }> {
  must(me, 'expert');
  const [mine, toLook] = await Promise.all([listOf(me, 'l.author_id = $2 AND l.partner IS NULL', 'DESC', most, me.accountId), listOf(me, `l.status = 'waiting' AND ${GOOD} AND (l.author_id IS DISTINCT FROM $2 OR l.partner IS NOT NULL)`, 'ASC', most, me.accountId)]);
  return { mine, toLook };
}
/** His own at any time; another man's only while it waits for the second look. An admin: once it was approved, and a partner's at any time. */
export async function lesson(me: Me, id: string): Promise<Lesson | null> {
  must(me, 'expert', 'admin', 'partner'); if (!UUID.test(id)) return null;
  const r = (await op().query(`SELECT ${COLS} FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE l.id = $1 AND (${me.role === 'admin' ? `l.status IN ('approved', 'live') OR (l.partner IS NOT NULL AND l.partner_id IS NULL)` : me.role === 'partner' ? hold(me) : `${hold(me)} OR (l.status = 'waiting' AND ${GOOD})`})`, me.role === 'admin' ? [id] : [id, me.accountId])).rows[0]; if (!r) return null;
  const looks = (await op().query(`SELECT k.said, k.note, k.as_role, k.version, k.captured_at, a.handle FROM operational.pro_lesson_looks k LEFT JOIN operational.accounts a ON a.id = k.looked_by WHERE k.lesson_id = $1 ORDER BY k.captured_at DESC LIMIT 50`, [id])).rows;
  return shape(r, me, looks.map((k) => ({ who: k.handle, as: k.as_role, said: k.said, note: k.note, version: k.version, at: k.captured_at.toISOString() })));
}
export async function newLesson(me: Me, title: string, more: Omit<Words, 'title'> = { body: '', sources: '', goals: [], sensitive: false }, partner?: string): Promise<{ ok: true; id: string } | { ok: false; reason: No }> {
  must(me, me.role === 'partner' ? 'partner' : partner === undefined ? 'expert' : 'admin'); const c = check({ ...more, title }); if (!c.ok) return c; const self = me.role === 'partner' ? await partnerOf(me.accountId) : null, w = c.words;
  if (me.role === 'partner' && self?.status !== 'live') return { ok: false, reason: 'not_listed' }; const from = self?.name ?? partner?.trim() ?? null;
  if (from === '') return { ok: false, reason: 'no_partner' }; if (from && from.length > MOST.partner) return { ok: false, reason: 'too_long' }; if (from && leadsOut(from)) return { ok: false, reason: 'leads_out' };
  const r = (await op().query(`INSERT INTO operational.pro_lessons (author_id, title, body, sources, goals, sensitive, partner, partner_id) SELECT $1, $2, $4, $5, $6, $7, $8, $9 WHERE (SELECT count(*) FROM operational.pro_lessons WHERE author_id = $1) < $3 RETURNING id`, [me.accountId, w.title, MOST.lessons, w.body, w.sources, w.goals, w.sensitive, from, self?.id ?? null])).rows[0]; if (!r) return { ok: false, reason: 'too_many' };
  await auditEvent(me.accountId, 'lesson.started', { lesson: r.id }); return { ok: true, id: r.id };
}
/** N120: he writes. Only a draft or a returned one, and only over the version he had open: two tabs never eat each other's words. */
export async function saveLesson(me: Me, id: string, version: number, w: Words, sign = false): Promise<{ ok: true } | { ok: false; reason: No }> {
  must(me, 'expert', 'admin', 'partner'); const c = check(w); if (!c.ok) return c; if (sign && !c.words.body) return { ok: false, reason: 'no_words' }; if (sign && !c.words.sources) return { ok: false, reason: 'no_sources' };
  if (!UUID.test(id)) return { ok: false, reason: 'gone' }; const x = c.words;
  const r = await op().query(`UPDATE operational.pro_lessons l SET title = $4, body = $5, sources = $6, goals = $7, sensitive = $8 OR marked_by_reader, version = version + 1, updated_at = now(), status = CASE WHEN $9 THEN 'waiting' ELSE status END, signed_at = CASE WHEN $9 THEN now() ELSE signed_at END WHERE id = $1 AND ${hold(me)} AND version = $3 AND status IN ('draft', 'returned')`, [id, me.accountId, version, x.title, x.body, x.sources, x.goals, x.sensitive, sign]);
  if (!r.rowCount) return { ok: false, reason: 'moved' };
  if (sign) await auditEvent(me.accountId, 'lesson.signed', { lesson: id }); return { ok: true };
}
/** He takes it back to change it. A live one leaves the men's page at once; it needs a new second look to return. */
export async function takeBack(me: Me, id: string): Promise<boolean> {
  must(me, 'expert', 'admin', 'partner'); if (!UUID.test(id)) return false; const r = await op().query(`UPDATE operational.pro_lessons l SET status = 'draft', live_at = NULL, updated_at = now() WHERE id = $1 AND ${hold(me)} AND status IN ('waiting', 'approved', 'live') AND ($3 OR status <> 'live')`, [id, me.accountId, me.role !== 'admin']); // an admin takes a live one down, with a note
  if (r.rowCount) await auditEvent(me.accountId, 'lesson.taken_back', { lesson: id }); return Boolean(r.rowCount);
}
export async function dropLesson(me: Me, id: string): Promise<boolean> {
  must(me, 'expert', 'admin', 'partner'); if (!UUID.test(id)) return false; const r = await op().query(`DELETE FROM operational.pro_lessons l WHERE id = $1 AND ${hold(me)} AND status IN ('draft', 'returned')`, [id, me.accountId]);
  if (r.rowCount) await auditEvent(me.accountId, 'lesson.deleted', { lesson: id }); return Boolean(r.rowCount);
}
/** PR-37 (a professional: approved or returned) and AD-10 (an admin: published or returned). The author is told. */
export async function look(me: Me, id: string, version: number, yes: boolean, note: string, says: { numbers?: boolean; sensitive?: boolean } = {}): Promise<{ ok: true } | { ok: false; reason: No }> {
  must(me, 'expert', 'admin'); const admin = me.role === 'admin', n = note.trim(); if (n.length > MOST.note) return { ok: false, reason: 'too_long' }; if (!yes && !n) return { ok: false, reason: 'no_note' }; if (!UUID.test(id)) return { ok: false, reason: 'gone' };
  const r = await inOne(async (c): Promise<{ no: No } | { author: string | null; own?: boolean }> => {
    const l = (await c.query(`SELECT l.author_id::text AS author, l.status, l.version, l.sensitive, l.partner, l.partner_id, l.title, l.body, l.sources, l.goals FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE l.id = $1 AND ${GOOD} FOR UPDATE OF l`, [id])).rows[0];
    if (!l) return { no: 'gone' }; if (l.author === me.accountId && !l.partner) return { no: 'yours' }; if (l.version !== version || l.status !== (admin ? 'approved' : 'waiting')) return { no: 'moved' }; if (admin && yes && (l.sensitive || says.sensitive)) return { no: 'sensitive' };
    if (yes && !says.numbers && numbersIn(l).length) return { no: 'numbers' };
    const said = yes ? (admin ? 'published' : 'approved') : 'returned', status = yes ? (admin ? 'live' : 'approved') : 'returned';
    await c.query(`UPDATE operational.pro_lessons SET status = $2, live_at = CASE WHEN $2 = 'live' THEN now() END, sensitive = sensitive OR $3, marked_by_reader = marked_by_reader OR $3, updated_at = now() WHERE id = $1`, [id, status, !!says.sensitive]);
    await c.query('INSERT INTO operational.pro_lesson_looks (lesson_id, version, looked_by, as_role, said, note) VALUES ($1, $2, $3, $4, $5, $6)', [id, version, me.accountId, me.role, said, n]); return { author: l.partner && !l.partner_id ? null : l.author, own: !!l.partner_id }; // a partner with no sign-in: the admins see it on their page
  });
  if ('no' in r) return { ok: false, reason: r.no };
  await auditEvent(me.accountId, yes ? (admin ? 'lesson.published' : 'lesson.approved') : 'lesson.returned', { lesson: id });
  if (r.author) void notify(r.author, 'System', yes ? (admin ? lines.lessonLive() : lines.lessonApproved()) : lines.lessonBack(), id, r.own ? 'partnerLesson' : 'lesson').catch(() => {}); return { ok: true };
}
/** AD-10: an admin marks one that waits for him. It is then not published before a clinician has looked. */
export async function markSensitive(me: Me, id: string, version: number): Promise<boolean> {
  must(me, 'admin'); if (!UUID.test(id)) return false;
  const ok = await inOne(async (c) => {
    if (!(await c.query(`UPDATE operational.pro_lessons SET sensitive = true, marked_by_reader = true, updated_at = now() WHERE id = $1 AND version = $2 AND status = 'approved' AND NOT marked_by_reader`, [id, version])).rowCount) return false;
    await c.query(`INSERT INTO operational.pro_lesson_looks (lesson_id, version, looked_by, as_role, said) VALUES ($1, $2, $3, 'admin', 'marked')`, [id, version, me.accountId]); return true;
  });
  if (ok) await auditEvent(me.accountId, 'lesson.marked', { lesson: id }); return ok;
}
/** AD-10: a live one off the men's page at once, a professional's or a partner's. It goes back with the note, and needs both looks again. */
export async function takeDown(me: Me, id: string, note: string, sensitive = false): Promise<{ ok: true } | { ok: false; reason: No }> {
  must(me, 'admin'); const n = note.trim(); if (!n) return { ok: false, reason: 'no_down_note' }; if (n.length > MOST.note) return { ok: false, reason: 'too_long' }; if (!UUID.test(id)) return { ok: false, reason: 'gone' };
  const l = await inOne(async (c) => {
    const r = (await c.query(`UPDATE operational.pro_lessons SET status = 'returned', live_at = NULL, sensitive = sensitive OR $2, marked_by_reader = marked_by_reader OR $2, updated_at = now() WHERE id = $1 AND status = 'live' RETURNING version, partner, partner_id, author_id::text AS author`, [id, sensitive])).rows[0];
    if (r) await c.query(`INSERT INTO operational.pro_lesson_looks (lesson_id, version, looked_by, as_role, said, note) VALUES ($1, $2, $3, 'admin', 'taken_down', $4)`, [id, r.version, me.accountId, n]); return r;
  });
  if (!l) return { ok: false, reason: 'moved' };
  await auditEvent(me.accountId, 'lesson.taken_down', { lesson: id });
  if (l.author && (!l.partner || l.partner_id)) void notify(l.author, 'System', lines.lessonDown(), id, l.partner_id ? 'partnerLesson' : 'lesson').catch(() => {}); return { ok: true };
}
/** s24: the admin who typed in a partner's lesson leaves; the partner's words stay, with no link to him. */
export const letGoOfPartners = (c: { query: (q: string, v: unknown[]) => Promise<unknown> }, accountId: string) => c.query('UPDATE operational.pro_lessons SET author_id = NULL WHERE author_id = $1 AND partner IS NOT NULL', [accountId]);
/** AD-10: what an admin can publish, oldest first, what is live, newest first, and (CP-04) partners' lessons that are not at that point yet. */
export async function forAdmin(me: Me, most = STAFF_LESSONS): Promise<{ waiting: Lesson[]; live: Lesson[]; partners: Lesson[] }> {
  must(me, 'admin');
  const [waiting, live, partners] = await Promise.all([listOf(me, `l.status = 'approved' AND ${GOOD}`, 'ASC', most), listOf(me, `l.status = 'live' AND ${GOOD}`, 'DESC', most), listOf(me, `l.partner IS NOT NULL AND l.partner_id IS NULL AND l.status NOT IN ('approved', 'live') AND ${GOOD}`, 'ASC', most)]);
  return { waiting, live, partners };
}
export const lessonsWaiting = async (): Promise<number> => (await op().query(`SELECT count(*)::int AS n FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE ((l.status = 'approved' AND NOT l.sensitive) OR (l.partner IS NOT NULL AND l.partner_id IS NULL AND l.status = 'returned')) AND ${GOOD}`)).rows[0].n;

/** What men read: live ones by a professional who is checked and staying. Never who looked at it, only that somebody did. */
export interface Read { id: string; title: string; by: string; partner: boolean; partnerId: string | null; minutes: number; body: string[]; sources: string[]; goals: string[]; at: string }
export const LESSONS_PAGE = 100;
export async function liveLessons(id?: string, most = LESSONS_PAGE): Promise<Read[]> {
  if (id !== undefined && !UUID.test(id)) return [];
  const { rows } = await op().query(`SELECT l.id, l.title, l.body, l.sources, l.goals, l.live_at, l.partner, l.partner_id::text AS partner_id, a.handle FROM operational.pro_lessons l LEFT JOIN operational.accounts a ON a.id = l.author_id WHERE l.status = 'live' AND NOT l.sensitive AND ${GOOD} AND ($1::uuid IS NULL OR l.id = $1) ORDER BY l.live_at DESC, l.id LIMIT $2`, [id ?? null, most]);
  return rows.map((r) => ({ id: r.id, title: r.title, by: r.partner ?? r.handle, partner: !!r.partner, partnerId: r.partner_id, minutes: Math.max(1, Math.round(r.body.split(/\s+/).length / 180)), body: r.body.split(/\n\s*\n/).filter((p: string) => p.trim()), sources: r.sources.split('\n').filter((s: string) => s.trim()), goals: r.goals, at: r.live_at.toISOString() }));
}
/** N121, N122 (F253): partners with no listing yet that men can read something by, A to Z, never by how much or how popular. */
export async function partnersWithLessons(): Promise<{ name: string; lessons: { id: string; title: string }[] }[]> {
  const by = new Map<string, { id: string; title: string }[]>(); for (const l of await liveLessons(undefined, 1000)) if (l.partner && !l.partnerId) by.set(l.by, [...(by.get(l.by) ?? []), { id: l.id, title: l.title }]);
  return [...by].map(([name, lessons]) => ({ name, lessons })).sort((a, b) => a.name.localeCompare(b.name));
}
/** CP-05, N122 (F268): one partner's own lessons, last changed first: all of them for himself, the live ones for men. Ask for one more than you show to know if there are older ones (F493) */
export async function partnerLessons(partnerId: string, all = false, most = LESSONS_PAGE): Promise<{ id: string; title: string; status: Status }[]> {
  return (await op().query(`SELECT l.id, l.title, l.status FROM operational.pro_lessons l WHERE l.partner_id = $1 AND ($2 OR (l.status = 'live' AND NOT l.sensitive AND ${LISTED})) ORDER BY l.updated_at DESC, l.id LIMIT $3`, [partnerId, all, most])).rows;
}
/** s23: his own lessons and what he said about others' */
export const lessonsExport = async (accountId: string) => ({
  written: (await op().query(`SELECT title, partner, body, sources, goals, sensitive, status, signed_at AS "signedAt", live_at AS "liveAt", captured_at AS at FROM operational.pro_lessons WHERE author_id = $1 ORDER BY captured_at`, [accountId])).rows,
  secondLooks: (await op().query(`SELECT said, note, captured_at AS at FROM operational.pro_lesson_looks WHERE looked_by = $1 ORDER BY captured_at`, [accountId])).rows
});
