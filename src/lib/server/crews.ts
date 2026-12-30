import { randomInt, randomBytes } from 'node:crypto';
import type { PoolClient } from 'pg';
import cfg from '../../../config/crews-community.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { createPost, type CreatePostResult } from './posts';
import { notBlocked, POST_FROM, POST_VISIBLE } from './post-access';
import gbv from '../../../config/gbv.v0.json';
import { notify, lines } from './notifications';

/**
 * F7 — crews (N86-N89, MJ-18, MJ-19, MJ-21, MJ-33). OPERATIONAL store. Rules, each held here:
 *  - a crew opens only when a moderator agrees to hold it; until grootman rules are approved he is also its guide;
 *  - matching uses only what the man picked (theme, language, time, then province), never anything about him;
 *  - at most `maxMembers` men, two who blocked each other are never put together, and he is never told that is why;
 *  - joining needs his yes to the charter; leaving is silent; no member count or figure leaves the crew;
 *  - the goal is shared: only "done" is ever shown, no winner, no Man Power;
 *  - the chat is posts in a members-only room (posts.ts), so the safety check, reports, blocks and delete are the usual ones.
 */
const c = cfg.crews;
export const isCrewId = (id: string) => /^k-[0-9a-f]{10}$/.test(id);
const THEMES = new Map(c.themes.map((t) => [t.id, t]));
/** F131: a theme with `open: false` (the private one, until its own consent exists) takes no new man by any way in. Men already in such a crew stay. */
const themeOpen = (id: string) => (THEMES.get(id) as { open?: boolean } | undefined)?.open !== false;
const CLOSED = c.themes.filter((t) => !themeOpen(t.id)).map((t) => t.id).filter((id) => /^[a-z]{1,24}$/.test(id));
const THEME_OPEN = CLOSED.length ? `w.theme NOT IN (${CLOSED.map((id) => `'${id}'`).join(', ')})` : 'true';
const NAME = /^[\p{L}\p{N}][\p{L}\p{N} '’&-]{1,38}[\p{L}\p{N}]$/u;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');
/** Monday of this week in South Africa (UTC+2, no daylight saving) */
const WEEK = `date_trunc('week', now() AT TIME ZONE 'Africa/Johannesburg')::date`;

export interface Picks { theme: string; language: string; time: string; province: string | null }
export const picksOk = (p: Picks) => THEMES.has(p.theme) && themeOpen(p.theme) && c.languages.includes(p.language) && c.times.includes(p.time) && (p.province === null || c.provinces.includes(p.province));
export interface CrewCard { id: string; name: string; theme: string; sensitive: boolean; language: string; time: string; province: string | null; guide: string; extraLine: string | null }
/** a moderator who is still one, and is not leaving */
const HELD = `EXISTS (SELECT 1 FROM operational.accounts h WHERE h.id = w.held_by AND h.role IN ('moderator', 'admin') AND h.deletion_requested_at IS NULL)`;
export const CREW_ALONE = `w.status = 'open' AND NOT ${HELD}`;
export const CARD = `w.id, w.name, w.theme, w.language, w.huddle_time, w.province, w.extra_line, ${HELD} AS held`;
type Row = { id: string; name: string; theme: string; language: string; huddle_time: string; province: string | null; extra_line: string | null; held: boolean };
export const card = (r: Row): CrewCard => ({ id: r.id, name: r.name, theme: THEMES.get(r.theme)?.label ?? r.theme, sensitive: THEMES.get(r.theme)?.sensitive === true, language: r.language, time: r.huddle_time, province: r.province, guide: r.held ? c.guideLine : c.noGuideLine, extraLine: r.extra_line });

/**
 * What he is shown: held, not full, he is not in it, and nobody in it has blocked him. A block HE made is not used here: he
 * could block a man, see which crew goes, and so learn where that man is. joinCrew alone keeps such a pair apart.
 */
export const FITS = `w.status = 'open' AND ${THEME_OPEN} AND ${HELD}
  AND (SELECT count(*) FROM operational.crew_members n WHERE n.crew_id = w.id) < ${Number(c.maxMembers)}
  AND NOT EXISTS (SELECT 1 FROM operational.crew_members n WHERE n.crew_id = w.id AND (n.account_id = $1 OR EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE b.blocker_id = n.account_id AND b.blocked_id = $1)))`;
export const APART = `NOT EXISTS (SELECT 1 FROM operational.crew_members n WHERE n.crew_id = w.id AND NOT ${notBlocked('$1', 'n.account_id')})`;

export const CREWS_PAGE = 50;
export async function openCrews(accountId: string, most = CREWS_PAGE): Promise<CrewCard[]> {
  const { rows } = await getPool('operational').query(`SELECT ${CARD} FROM operational.crews w WHERE ${FITS} ORDER BY w.name, w.id LIMIT $2`, [accountId, most]);
  return rows.map(card);
}

/** N87: his picks exactly, his own province first; no crew fits → he goes on the wait list, once. */
export async function matchCrew(accountId: string, p: Picks): Promise<{ ok: true; crew: CrewCard | null } | { ok: false; reason: 'bad_request' }> {
  if (!picksOk(p)) return { ok: false, reason: 'bad_request' };
  const op = getPool('operational');
  const { rows } = await op.query(
    `SELECT ${CARD} FROM operational.crews w WHERE ${FITS} AND w.theme = $2 AND w.language = $3 AND w.huddle_time = $4
      ORDER BY (w.province IS NOT DISTINCT FROM $5) DESC, w.captured_at, w.id LIMIT 1`, [accountId, p.theme, p.language, p.time, p.province]);
  if (rows[0]) return { ok: true, crew: card(rows[0]) };
  await op.query(
    `INSERT INTO operational.crew_waits (account_id, theme, language, huddle_time, province) VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (account_id) DO UPDATE SET theme = EXCLUDED.theme, language = EXCLUDED.language, huddle_time = EXCLUDED.huddle_time, province = EXCLUDED.province, told_at = NULL, captured_at = now()`,
    [accountId, p.theme, p.language, p.time, p.province]);
  return { ok: true, crew: null };
}
export async function stopWaiting(accountId: string): Promise<void> {
  await getPool('operational').query(`DELETE FROM operational.crew_waits WHERE account_id = $1`, [accountId]);
}

/** MJ-18: a code opens the charter of one crew; full, closed, unknown and blocked all answer the same. */
export async function crewByCode(accountId: string, code: string): Promise<CrewCard | null> {
  const { rows } = await getPool('operational').query(`SELECT ${CARD} FROM operational.crews w WHERE ${FITS} AND w.code = $2`, [accountId, String(code).toUpperCase().replace(/[\s-]/g, '')]);
  return rows[0] ? card(rows[0]) : null;
}

export async function crewForJoining(accountId: string, id: string): Promise<CrewCard | null> {
  if (!isCrewId(id)) return null;
  const { rows } = await getPool('operational').query(`SELECT ${CARD} FROM operational.crews w WHERE ${FITS} AND w.id = $2`, [accountId, id]);
  return rows[0] ? card(rows[0]) : null;
}

export type JoinReason = 'not_open' | 'too_many';
export async function joinCrew(accountId: string, id: string): Promise<{ ok: true } | { ok: false; reason: JoinReason }> {
  if (!isCrewId(id)) return { ok: false, reason: 'not_open' };
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    // one man at a time per crew (the size holds), and one join at a time per man (his own limit holds)
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('crew-man:' || $1::text))`, [accountId]);
    await client.query(`SELECT 1 FROM operational.crews WHERE id = $1 FOR UPDATE`, [id]);
    if ((await client.query(`SELECT 1 FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [id, accountId])).rowCount) { await client.query('COMMIT'); return { ok: true }; }
    if (await placesTaken(client, accountId) >= c.maxCrewsPerMan) { await client.query('ROLLBACK'); return { ok: false, reason: 'too_many' }; }
    if (!(await client.query(`SELECT 1 FROM operational.crews w WHERE ${FITS} AND ${APART} AND w.id = $2`, [accountId, id])).rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_open' }; }
    await addMan(client, id, accountId);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(accountId, 'room.joined', {}); // the same event as every other room, never which
  return { ok: true };
}
/** crews he is in, and one he has asked for: that one puts him in when a moderator says yes. Call with his lock held. */
const placesTaken = async (client: PoolClient, accountId: string): Promise<number> => (await client.query(
  `SELECT (SELECT count(*) FROM operational.crew_members WHERE account_id = $1)::int + (SELECT count(*) FROM operational.crews WHERE requested_by = $1 AND status = 'requested')::int AS n`, [accountId])).rows[0].n;
export async function addMan(client: PoolClient, id: string, accountId: string, yes: { at: Date; version: string } = { at: new Date(), version: c.charterVersion }) {
  // F131: the last line of defence for every way in (join, a moderator's yes, a move, a merge): a closed theme takes nobody
  if (!(await client.query(`SELECT 1 FROM operational.crews w WHERE w.id = $1 AND ${THEME_OPEN}`, [id])).rowCount) throw new Error('crew theme is closed');
  await client.query(`INSERT INTO operational.crew_members (crew_id, account_id, charter_version, agreed_at) VALUES ($1, $2, $3, $4)`, [id, accountId, yes.version, yes.at]);
  await client.query(`INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`, [id, accountId]);
  await client.query(`DELETE FROM operational.crew_waits WHERE account_id = $1`, [accountId]);
}

/** everything a crew holds about him except his messages; the caller owns the transaction */
export async function removeMan(client: PoolClient, id: string, accountId: string): Promise<boolean> {
  if (!(await client.query(`DELETE FROM operational.crew_members WHERE crew_id = $1 AND account_id = $2`, [id, accountId])).rowCount) return false;
  for (const t of ['room_members', 'room_prefs']) await client.query(`DELETE FROM operational.${t} WHERE room_id = $1 AND account_id = $2`, [id, accountId]);
  for (const t of ['crew_goal_ticks', 'crew_huddle_passes', 'crew_huddle_presence', 'crew_awards']) await client.query(`DELETE FROM operational.${t} WHERE crew_id = $1 AND account_id = $2`, [id, accountId]);
  await client.query(`DELETE FROM operational.crew_award_picks WHERE crew_id = $1 AND $2 IN (from_id, to_id)`, [id, accountId]);
  return true;
}
/** MJ-21: silent. His messages stay (he can delete them); his ticks and settings go. */
export async function leaveCrew(accountId: string, id: string): Promise<boolean> {
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT 1 FROM operational.crews WHERE id = $1 FOR UPDATE`, [id]);
    if (!(await removeMan(client, id, accountId))) { await client.query('ROLLBACK'); return false; }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(accountId, 'room.left', {});
  return true;
}
/** MJ-21 "Ask the guide to move me": only the moderators' page sees it; nobody in the crew is told. */
export async function askToMove(accountId: string, id: string, on: boolean): Promise<boolean> {
  const r = await getPool('operational').query(`UPDATE operational.crew_members SET wants_move_at = CASE WHEN $3 THEN COALESCE(wants_move_at, now()) END WHERE crew_id = $1 AND account_id = $2`, [id, accountId, on]);
  return (r.rowCount ?? 0) > 0;
}

export async function requestCrew(accountId: string, r: Picks & { name: string; extraLine?: string }): Promise<{ ok: true; id: string } | { ok: false; reason: 'bad_name' | 'bad_request' | 'too_many_open' | 'too_many' }> {
  const name = String(r.name ?? '').trim().replace(/\s+/g, ' '), extra = String(r.extraLine ?? '').trim();
  if (!NAME.test(name)) return { ok: false, reason: 'bad_name' };
  if (!picksOk(r) || extra.length > 200) return { ok: false, reason: 'bad_request' };
  const slot = (c.huddle.slots as Record<string, { weekday: number; minute: number }>)[r.time];
  const id = 'k-' + randomBytes(5).toString('hex');
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('crew-man:' || $1::text))`, [accountId]);
    const no = (await client.query(`SELECT 1 FROM operational.crews WHERE requested_by = $1 AND status = 'requested'`, [accountId])).rowCount ? 'too_many_open' as const
      : await placesTaken(client, accountId) >= c.maxCrewsPerMan ? 'too_many' as const : null;
    if (no) { await client.query('ROLLBACK'); return { ok: false, reason: no }; }
    await client.query(
      `INSERT INTO operational.crews (id, name, theme, language, huddle_time, province, extra_line, code, requested_by, charter_version, huddle_weekday, huddle_minute) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
      [id, name, r.theme, r.language, r.time, r.province, extra || null, newCode(), accountId, c.charterVersion, slot.weekday, slot.minute]);
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(accountId, 'crew.requested', {}); // never which: a crew's theme can say something about his health
  return { ok: true, id };
}

/** N86: his crews, what he asked for, and his place on the wait list. */
export async function myCrews(accountId: string) {
  const op = getPool('operational');
  const [mine, asked, wait] = await Promise.all([
    op.query(`SELECT ${CARD} FROM operational.crews w JOIN operational.crew_members m ON m.crew_id = w.id AND m.account_id = $1 WHERE w.status = 'open' ORDER BY m.agreed_at`, [accountId]),
    op.query(`SELECT name, status, CASE WHEN status = 'declined' THEN reason END AS reason FROM operational.crews WHERE requested_by = $1 AND status IN ('requested', 'declined') ORDER BY captured_at DESC LIMIT 3`, [accountId]),
    op.query(`SELECT theme, language, huddle_time AS time FROM operational.crew_waits WHERE account_id = $1`, [accountId])
  ]);
  const w = wait.rows[0];
  return { crews: mine.rows.map(card), requests: asked.rows as { name: string; status: string; reason: string | null }[], waiting: w ? { theme: THEMES.get(w.theme)?.label ?? w.theme, language: w.language as string, time: w.time as string } : null };
}

export interface CrewMessage { id: string; handle: string; body: string; at: string; mine: boolean; reply: boolean; card: string | null }
const CHAT = `SELECT p.id, a.handle, p.body, p.card, p.created_at, (p.account_id = $1) AS mine, (p.parent_id IS NOT NULL) AS reply, to_char(p.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') || '_' || p.id AS cursor
  ${POST_FROM} WHERE p.room_id = $2 AND ${POST_VISIBLE} AND ${notBlocked('$1', 'p.account_id')}`;
const asMessage = (m: { id: string; handle: string; body: string; card: string | null; created_at: Date; mine: boolean; reply: boolean }): CrewMessage => ({ id: m.id, handle: m.handle, body: m.body, card: m.card, at: m.created_at.toISOString(), mine: m.mine, reply: m.reply });
/** the crew's messages in one stretch of time (a huddle), oldest first, the newest 100; the caller checked he is in the crew */
export async function chatRows(accountId: string, id: string, t: { from: Date; to: Date | null }): Promise<CrewMessage[]> {
  const { rows } = await getPool('operational').query(`${CHAT} AND p.created_at >= $3 AND ($4::timestamptz IS NULL OR p.created_at <= $4) ORDER BY p.created_at DESC, p.id DESC LIMIT 100`, [accountId, id, t.from, t.to]);
  return rows.reverse().map(asMessage);
}
export interface CrewPage extends CrewCard {
  code: string; members: { handle: string; me: boolean }[]; goal: { text: string; done: string[]; mine: boolean } | null;
  me: { hideRow: boolean; muteNudges: boolean; suggest: boolean; wantsMove: boolean };
  messages: CrewMessage[]; older: string | null;
}
/** N89, for its members alone; anyone else gets nothing, not even that it exists. */
export async function crewPage(accountId: string, id: string, before?: string | null): Promise<CrewPage | null> {
  if (!isCrewId(id)) return null;
  const op = getPool('operational');
  const w = (await op.query(
    `SELECT ${CARD}, w.code, m.hide_row, m.mute_nudges, m.suggestion_done, m.wants_move_at FROM operational.crews w
       JOIN operational.crew_members m ON m.crew_id = w.id AND m.account_id = $1 WHERE w.id = $2 AND w.status = 'open'`, [accountId, id])).rows[0];
  if (!w) return null;
  const at = /^\d{4}-\d\d-\d\dT[\d:.]+Z_[0-9a-f-]{36}$/.test(String(before ?? '')) ? String(before).split('_') : [null, null];
  const [men, goal, chat] = await Promise.all([
    op.query(`SELECT a.handle, (m.account_id = $1) AS me FROM operational.crew_members m JOIN operational.accounts a ON a.id = m.account_id AND a.deletion_requested_at IS NULL
               WHERE m.crew_id = $2 AND (NOT m.hide_row OR m.account_id = $1) AND ${notBlocked('$1', 'm.account_id')} ORDER BY (m.account_id = $1) DESC, lower(a.handle)`, [accountId, id]),
    op.query(`SELECT g.goal, EXISTS (SELECT 1 FROM operational.crew_goal_ticks t WHERE t.crew_id = g.crew_id AND t.week = g.week AND t.account_id = $1) AS mine,
                     ARRAY(SELECT a.handle FROM operational.crew_goal_ticks t JOIN operational.accounts a ON a.id = t.account_id AND a.deletion_requested_at IS NULL
                             JOIN operational.crew_members m ON m.crew_id = t.crew_id AND m.account_id = t.account_id
                            WHERE t.crew_id = g.crew_id AND t.week = g.week AND t.account_id <> $1 AND NOT m.hide_row AND ${notBlocked('$1', 't.account_id')} ORDER BY lower(a.handle)) AS done
                FROM operational.crew_goals g WHERE g.crew_id = $2 AND g.week = ${WEEK}`, [accountId, id]),
    op.query(`${CHAT} AND ($3::timestamptz IS NULL OR (p.created_at, p.id) < ($3::timestamptz, $4::uuid)) ORDER BY p.created_at DESC, p.id DESC LIMIT ${Number(c.messagesPerPage) + 1}`, [accountId, id, at[0], at[1]])
  ]);
  const page = chat.rows.slice(0, c.messagesPerPage), g = goal.rows[0];
  return {
    ...card(w), code: w.code, members: men.rows, goal: g ? { text: g.goal, done: g.done, mine: g.mine } : null,
    me: { hideRow: w.hide_row, muteNudges: w.mute_nudges, suggest: !w.suggestion_done, wantsMove: w.wants_move_at !== null },
    messages: page.reverse().map(asMessage),
    older: chat.rows.length > c.messagesPerPage ? page[0].cursor : null
  };
}

export const sayInCrew = (accountId: string, id: string, body: string, clientRef?: string, card?: string): Promise<CreatePostResult> =>
  createPost({ accountId, roomId: id, body, clientRef, card });

export async function setMine(accountId: string, id: string, s: { hideRow?: boolean; muteNudges?: boolean; suggestionDone?: true }): Promise<boolean> {
  const r = await getPool('operational').query(
    `UPDATE operational.crew_members SET hide_row = COALESCE($3, hide_row), mute_nudges = COALESCE($4, mute_nudges), suggestion_done = suggestion_done OR $5 WHERE crew_id = $1 AND account_id = $2`,
    [id, accountId, s.hideRow ?? null, s.muteNudges ?? null, s.suggestionDone === true]);
  return (r.rowCount ?? 0) > 0;
}

export const isIn = async (accountId: string, id: string) => ((await getPool('operational').query(`SELECT 1 FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id AND w.status = 'open' WHERE m.crew_id = $1 AND m.account_id = $2`, [id, accountId])).rowCount ?? 0) > 0;

/** MJ-33: one goal a week, picked from the reviewed list by whoever gets there first. */
export async function setGoal(accountId: string, id: string, goal: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'bad_request' | 'already_set' }> {
  if (!c.goals.includes(goal)) return { ok: false, reason: 'bad_request' };
  if (!(await isIn(accountId, id))) return { ok: false, reason: 'not_found' };
  const r = await getPool('operational').query(`INSERT INTO operational.crew_goals (crew_id, week, goal, set_by) VALUES ($1, ${WEEK}, $2, $3) ON CONFLICT DO NOTHING`, [id, goal, accountId]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'already_set' };
}
export async function tickGoal(accountId: string, id: string, done: boolean): Promise<{ ok: true } | { ok: false; reason: 'not_found' }> {
  if (!(await isIn(accountId, id))) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  if (!done) { await op.query(`DELETE FROM operational.crew_goal_ticks WHERE crew_id = $1 AND account_id = $2 AND week = ${WEEK}`, [id, accountId]); return { ok: true }; }
  const r = await op.query(
    `INSERT INTO operational.crew_goal_ticks (crew_id, week, account_id) SELECT crew_id, week, $2 FROM operational.crew_goals WHERE crew_id = $1 AND week = ${WEEK}
     ON CONFLICT (crew_id, week, account_id) DO UPDATE SET pipeline_version = EXCLUDED.pipeline_version`, [id, accountId]);
  return r.rowCount ? { ok: true } : { ok: false, reason: 'not_found' };
}

/** "Missed you" (Δ048): once a week per man; the answer is the same whether he muted these or not. */
export async function missedYou(accountId: string, id: string, handle: string): Promise<{ ok: true } | { ok: false; reason: 'not_found' | 'already_sent' }> {
  if (!(await isIn(accountId, id))) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const to = (await op.query(
    `SELECT m.account_id, m.mute_nudges FROM operational.crew_members m JOIN operational.accounts a ON a.id = m.account_id AND a.deletion_requested_at IS NULL
      WHERE m.crew_id = $2 AND lower(a.handle) = lower($3) AND m.account_id <> $1 AND NOT m.hide_row AND ${notBlocked('$1', 'm.account_id')}`, [accountId, id, handle])).rows[0];
  if (!to) return { ok: false, reason: 'not_found' };
  const r = await op.query(`INSERT INTO operational.crew_nudges (crew_id, from_id, to_id, week) VALUES ($1, $2, $3, ${WEEK}) ON CONFLICT DO NOTHING`, [id, accountId, to.account_id]);
  if (!r.rowCount) return { ok: false, reason: 'already_sent' };
  if (!to.mute_nudges) void notify(to.account_id, 'System', lines.missedYou(), id, 'crew_nudge', accountId);
  return { ok: true };
}

/* ---- the moderators' side ---- */
type Staff = { accountId: string; role: string };
const DECIDERS = new Set(['moderator', 'admin']);
export async function crewRequests(staff: Staff) {
  if (!DECIDERS.has(staff.role)) return [];
  const { rows } = await getPool('operational').query(
    `SELECT ${CARD}, a.handle, w.requested_by AS author FROM operational.crews w JOIN operational.accounts a ON a.id = w.requested_by AND a.deletion_requested_at IS NULL WHERE w.status = 'requested' ORDER BY w.captured_at LIMIT 50`);
  return rows.map((r) => ({ ...card(r), handle: r.handle as string, author: r.author as string }));
}
export async function moveRequests(staff: Staff) {
  if (!DECIDERS.has(staff.role)) return [];
  return (await getPool('operational').query(
    `SELECT w.id, w.name, a.handle, m.account_id AS author FROM operational.crew_members m JOIN operational.crews w ON w.id = m.crew_id JOIN operational.accounts a ON a.id = m.account_id
      WHERE m.wants_move_at IS NOT NULL AND (w.held_by = $1 OR $2 = 'admin') ORDER BY m.wants_move_at LIMIT 50`, [staff.accountId, staff.role])).rows as { id: string; name: string; handle: string; author: string }[];
}
/** Yes = he holds it: the room opens, the man who asked is in it, and men waiting for exactly this are told (never one who is blocked by, or has blocked, a man in it). */
export async function decideCrew(staff: Staff, id: string, d: { yes: boolean; reason: string }): Promise<{ ok: true } | { ok: false; reason: 'forbidden' | 'not_found' | 'reason_required' }> {
  if (!DECIDERS.has(staff.role)) return { ok: false, reason: 'forbidden' };
  const reason = String(d.reason ?? '').trim();
  if (!d.yes && (!reason || reason.length > 300)) return { ok: false, reason: 'reason_required' };
  if (!isCrewId(id)) return { ok: false, reason: 'not_found' };
  const client = await getPool('operational').connect();
  let who = '', waiting: string[] = [];
  try {
    await client.query('BEGIN');
    const w = (await client.query(
      `UPDATE operational.crews SET status = $2, held_by = $3, reason = $4, decided_at = now() WHERE id = $1 AND status = 'requested' AND requested_by <> $5${d.yes ? ` AND ${THEME_OPEN.replaceAll('w.theme', 'theme')}` : ''} RETURNING *`,
      [id, d.yes ? 'open' : 'declined', d.yes ? staff.accountId : null, d.yes ? null : reason, staff.accountId])).rows[0];
    if (!w) { await client.query('ROLLBACK'); return { ok: false, reason: 'not_found' }; }
    who = w.requested_by;
    if (d.yes) {
      await client.query(`INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, tier, held_by) VALUES ($1, $2, 'A crew', false, NULL, true, 'crew', $3)`, [id, w.name, staff.accountId]);
      await addMan(client, id, who, { at: w.agreed_at, version: w.charter_version });
      waiting = (await client.query(
        `UPDATE operational.crew_waits v SET told_at = now() WHERE v.theme = $1 AND v.language = $2 AND v.huddle_time = $3 AND v.account_id <> $4 AND ${notBlocked('$4', 'v.account_id')} RETURNING v.account_id`,
        [w.theme, w.language, w.huddle_time, who])).rows.map((x) => x.account_id);
    }
    await client.query('COMMIT');
  } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.release(); }
  await auditEvent(staff.accountId, 'crew.decided', { crewId: id });
  void notify(who, 'System', d.yes ? lines.crewOpen() : lines.crewDeclined(), id, d.yes ? 'crew_yours' : 'crew_asked');
  for (const m of waiting) void notify(m, 'System', lines.crewFound(), id, 'crew_wait');
  return { ok: true };
}

/** Crews whose moderator has gone: nobody new can join until another one takes it over. */
export async function crewsWithoutHolder(staff: Staff): Promise<{ id: string; name: string }[]> {
  if (!DECIDERS.has(staff.role)) return [];
  return (await getPool('operational').query(`SELECT w.id, w.name FROM operational.crews w WHERE ${CREW_ALONE} ORDER BY w.name LIMIT 50`)).rows;
}
export async function takeOver(staff: Staff, id: string): Promise<boolean> {
  if (!DECIDERS.has(staff.role) || !isCrewId(id)) return false;
  const op = getPool('operational'), was = (await op.query(`SELECT w.held_by FROM operational.crews w WHERE w.id = $1 AND ${CREW_ALONE}`, [id])).rows[0];
  if (!was) return false;
  // F458: of two who press at once the second finds another holder than he read, and is told no
  const r = await op.query(
    `WITH w AS (UPDATE operational.crews w SET held_by = $2 WHERE w.id = $1 AND w.status = 'open' AND w.held_by IS NOT DISTINCT FROM $3 RETURNING w.id)
     UPDATE operational.rooms r SET held_by = $2 FROM w WHERE r.id = w.id`, [id, staff.accountId, was.held_by]);
  if (r.rowCount) await auditEvent(staff.accountId, 'crew.held', { crewId: id });
  return (r.rowCount ?? 0) > 0;
}

/** Where a man who asked to move could go: open, held and with a place. */
export async function crewsWithRoom(staff: Staff): Promise<{ id: string; label: string }[]> {
  if (!DECIDERS.has(staff.role)) return [];
  const { rows } = await getPool('operational').query(
    `SELECT ${CARD} FROM operational.crews w WHERE w.status = 'open' AND ${HELD} AND (SELECT count(*) FROM operational.crew_members n WHERE n.crew_id = w.id) < ${Number(c.maxMembers)} ORDER BY w.name LIMIT 100`);
  return rows.map((r) => ({ id: r.id, label: [r.name, card(r).theme, r.language, r.huddle_time].join(' · ') }));
}
/** MJ-21: the moderator offers another crew; the man reads its charter and decides. Nobody is moved. */
export async function offerMove(staff: Staff, from: string, handle: string, to: string): Promise<boolean> {
  if (!(await crewsWithRoom(staff)).some((w) => w.id === to) || from === to) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.crew_members m SET wants_move_at = NULL FROM operational.crews w, operational.accounts a
      WHERE m.crew_id = $1 AND w.id = m.crew_id AND a.id = m.account_id AND lower(a.handle) = lower($2) AND m.wants_move_at IS NOT NULL AND (w.held_by = $3 OR $4 = 'admin') RETURNING m.account_id`,
    [from, handle, staff.accountId, staff.role]);
  if (!r.rowCount) return false;
  await auditEvent(staff.accountId, 'crew.move_offered', {});
  void notify(r.rows[0].account_id, 'System', lines.crewOffer(), to, 'crew_move');
  return true;
}
/** N87: what men are waiting for, so staff know which crew to start. Never who. */
export async function waitingFor(staff: Staff): Promise<{ theme: string; language: string; time: string; n: number }[]> {
  if (!DECIDERS.has(staff.role)) return [];
  const { rows } = await getPool('operational').query(`SELECT theme, language, huddle_time AS time, count(*)::int AS n FROM operational.crew_waits GROUP BY 1, 2, 3 ORDER BY n DESC, 1, 2, 3 LIMIT 20`);
  return rows.map((r) => ({ ...r, theme: THEMES.get(r.theme)?.label ?? r.theme }));
}

/** Operator, 17 Oct: a crew on a private theme takes only the gentle stickers; null = all of them. */
export async function crewStickers(roomId: string): Promise<string[] | null> {
  if (!isCrewId(roomId)) return null;
  const w = (await getPool('operational').query(`SELECT theme FROM operational.crews WHERE id = $1`, [roomId])).rows[0];
  return THEMES.get(w?.theme)?.sensitive === true ? gbv.room.allowedStickerCategories : null;
}
