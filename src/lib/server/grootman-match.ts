import type { PoolClient, QueryResult } from 'pg';
import { getPool } from './db';
import { auditEvent } from './audit';
import { onBreak } from './grootman-break';
import { paused } from './grootman-pause';
import { room } from './grootman-places';
import { stepsBack } from './grootman-step-back';
import { lines, notify, type Why } from './notifications';
import { recordStaffRead } from './staff-read';

/**
 * F149 (A25, GM-10, GM-40 to GM-42) — a man asks for a grootman, an admin suggests one by hand, and they are paired only when
 * both say yes. OPERATIONAL store. Nobody is scored or picked by a machine: the admin sees the language he asked for, who has a
 * free place and what each man already shows on his own profile. No reason is ever asked for. When a pairing ends, or somebody
 * says no, the other is told that and nothing more.
 * A grootman here is a man who has walked with someone before: making a new one (references, checks, training) is not in the app.
 */
/** one change at a time for all of matching: it is rare, and this way no grootman can be given one man too many */
const LOCK = `SELECT pg_advisory_xact_lock(hashtext('grootman-match'))`;
async function inTurn<T>(job: (c: PoolClient) => Promise<T>): Promise<T> {
  const c = await getPool('operational').connect();
  try {
    await c.query('BEGIN'); await c.query(LOCK);
    const r = await job(c);
    await c.query('COMMIT');
    return r;
  } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); }
}
const tell = (who: string, why: Why & keyof typeof lines, text: string, from: string | null = null, ref: string | null = null) => void notify(who, 'Mentions', text, ref, why, from).catch(() => {});
const handleOf = async (c: Pick<PoolClient, 'query'>, id: string): Promise<string> => (await c.query('SELECT handle FROM operational.accounts WHERE id = $1', [id])).rows[0]?.handle ?? '';

/** neither man has blocked the other, and the grootman's role is not paused (F160): either, while they are deciding, hides the offer from both */
const NO_BLOCK = (g: string) => `NOT ${paused(g)} AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE (b.blocker_id = ${g} AND b.blocked_id = k.member_id) OR (b.blocker_id = k.member_id AND b.blocked_id = ${g}))`;

/** the men he walks with, and the ones he has been asked about: both take a place */
const PLACES = (g: string) => `((SELECT count(*) FROM operational.mentorship x WHERE x.grootman_id = ${g} AND x.status = 'active') + (SELECT count(*) FROM operational.grootman_matches y WHERE y.grootman_id = ${g} AND y.closed_at IS NULL))::int`;

export interface Ask { at: string; language: string | null; offer: { handle: string; said: boolean; province: string | null; languages: string[] } | null }
/** where his own ask stands, or null */
export async function myAsk(memberId: string): Promise<Ask | null> {
  const r = (await getPool('operational').query(
    `SELECT k.captured_at, k.language, g.handle, x.member_yes_at IS NOT NULL AS said, p.shown_province AS province, coalesce(p.languages, '{}') AS languages FROM operational.grootman_asks k
       LEFT JOIN operational.grootman_matches x ON x.ask_id = k.id AND x.closed_at IS NULL AND ${NO_BLOCK('x.grootman_id')} LEFT JOIN operational.accounts g ON g.id = x.grootman_id
       LEFT JOIN operational.profiles p ON p.account_id = g.id WHERE k.member_id = $1 AND k.closed_at IS NULL`, [memberId])).rows[0];
  return r ? { at: r.captured_at.toISOString(), language: r.language, offer: r.handle ? { handle: r.handle, said: r.said, province: r.province, languages: r.languages } : null } : null;
}

/** He asks. If a grootman walks with him now, that pairing ends at once, and the grootman is told only that it ended. */
export async function askForGrootman(memberId: string, language: string | null): Promise<void> {
  const ended = await inTurn(async (c) => {
    const old = (await c.query(`UPDATE operational.mentorship SET status = 'ended' WHERE member_id = $1 AND status = 'active' RETURNING id, grootman_id`, [memberId])).rows as { id: string; grootman_id: string }[];
    await c.query(`INSERT INTO operational.grootman_asks (member_id, language) VALUES ($1, $2)
      ON CONFLICT (member_id) WHERE closed_at IS NULL DO UPDATE SET language = EXCLUDED.language`, [memberId, language]);
    return { old, me: await handleOf(c, memberId) };
  });
  await auditEvent(memberId, 'grootman.asked', { ended: ended.old.length });
  for (const o of ended.old) tell(o.grootman_id, 'grootEnded', lines.grootEnded(ended.me), null, o.id); // from nobody: a mute must not hide that it is over
}

/** He takes it back. False: he was not waiting. */
export async function takeBackAsk(memberId: string): Promise<boolean> {
  const done = await inTurn(async (c) => {
    const k = (await c.query(`UPDATE operational.grootman_asks SET closed_at = now(), closed_as = 'taken_back' WHERE member_id = $1 AND closed_at IS NULL RETURNING id`, [memberId])).rows[0];
    if (k) await c.query('UPDATE operational.grootman_matches SET closed_at = now() WHERE ask_id = $1 AND closed_at IS NULL', [k.id]);
    return !!k;
  });
  if (done) await auditEvent(memberId, 'grootman.ask_taken_back', {});
  return done;
}

export interface Offer { id: string; handle: string; language: string | null; province: string | null; languages: string[]; said: boolean }
/** GM-10: the men he has been asked about. What each shows on his own profile, and the language he asked for; nothing else. */
export async function myOffers(grootmanId: string): Promise<Offer[]> {
  const { rows } = await getPool('operational').query(
    `SELECT x.id, a.handle, k.language, p.shown_province AS province, coalesce(p.languages, '{}') AS languages, x.grootman_yes_at IS NOT NULL AS said
       FROM operational.grootman_matches x JOIN operational.grootman_asks k ON k.id = x.ask_id JOIN operational.accounts a ON a.id = k.member_id
       LEFT JOIN operational.profiles p ON p.account_id = a.id
      WHERE x.grootman_id = $1 AND x.closed_at IS NULL AND a.deletion_requested_at IS NULL AND ${NO_BLOCK('x.grootman_id')} ORDER BY x.captured_at`, [grootmanId]);
  return rows;
}

/** One of the two answers. Paired when both have said yes; a no closes it, and the man goes on waiting. 'gone': it is no longer open. */
export async function answerMatch(who: { member: string } | { grootman: string; matchId: string }, yes: boolean): Promise<'waiting' | 'paired' | 'no' | 'gone'> {
  const isMan = 'member' in who;
  const r = await inTurn(async (c) => {
    const x = (await c.query(
      `SELECT x.id, x.ask_id, x.grootman_id, k.member_id, x.member_yes_at, x.grootman_yes_at, m.handle AS man, g.handle AS groot
         FROM operational.grootman_matches x JOIN operational.grootman_asks k ON k.id = x.ask_id AND k.closed_at IS NULL
         JOIN operational.accounts m ON m.id = k.member_id JOIN operational.accounts g ON g.id = x.grootman_id
        WHERE x.closed_at IS NULL AND m.deletion_requested_at IS NULL AND ${NO_BLOCK('g.id')} AND ${isMan ? 'k.member_id = $1' : 'x.grootman_id = $1 AND x.id = $2'}`, isMan ? [who.member] : [who.grootman, who.matchId])).rows[0];
    if (!x) return null;
    if (!yes) {
      await c.query('UPDATE operational.grootman_matches SET closed_at = now() WHERE id = $1', [x.id]);
      return { ...x, now: 'no' as const };
    }
    await c.query(`UPDATE operational.grootman_matches SET ${isMan ? 'member_yes_at = coalesce(member_yes_at, now())' : 'grootman_yes_at = coalesce(grootman_yes_at, now())'} WHERE id = $1`, [x.id]);
    if (!(isMan ? x.grootman_yes_at : x.member_yes_at)) return { ...x, now: 'waiting' as const };
    await c.query('UPDATE operational.grootman_matches SET closed_at = now() WHERE id = $1', [x.id]);
    await c.query(`UPDATE operational.grootman_asks SET closed_at = now(), closed_as = 'paired' WHERE id = $1`, [x.ask_id]);
    // a pair that walked together before starts again from today
    await c.query(`INSERT INTO operational.mentorship (member_id, grootman_id, derived_from) VALUES ($1, $2, 'grootman_match')
      ON CONFLICT (member_id, grootman_id) DO UPDATE SET status = 'active', created = now(), derived_from = EXCLUDED.derived_from`, [x.member_id, x.grootman_id]);
    return { ...x, now: 'paired' as const };
  });
  if (!r) return 'gone';
  await auditEvent(isMan ? r.member_id : r.grootman_id, `grootman.match_${r.now}`, {});
  if (r.now === 'paired') { tell(r.member_id, 'grootPaired', lines.grootPaired(r.groot)); tell(r.grootman_id, 'grootPairedHis', lines.grootPairedHis(r.man)); }
  // a no: the other is told only if he had said yes and so is waiting on it. Never who said no, or why.
  if (r.now === 'no' && isMan && r.grootman_yes_at) tell(r.grootman_id, 'grootNoMatch', lines.grootNoMatch());
  if (r.now === 'no' && !isMan) tell(r.member_id, 'grootStillLooking', lines.grootStillLooking());
  return r.now;
}

export interface Waiting { askId: string; handle: string; at: string; language: string | null; province: string | null; offer: { handle: string; at: string } | null; free: { handle: string; places: string; languages: string[]; speaksIt: boolean; province: string | null }[] }
const FREE = `SELECT g.id, g.handle, ${PLACES('g.id')} AS taken, ${room('g.id')} AS room, p.shown_province AS province, coalesce(p.languages, '{}') AS languages
   FROM operational.accounts g LEFT JOIN operational.profiles p ON p.account_id = g.id
  WHERE g.role = 'member' AND g.deletion_requested_at IS NULL AND NOT ${onBreak('g.id')} AND NOT ${stepsBack('g.id')}
    AND EXISTS (SELECT 1 FROM operational.mentorship h WHERE h.grootman_id = g.id)`;
/** may this grootman be suggested to this man? Not himself, no block either way, not one he has had or been offered before */
const FITS = `g.id <> k.member_id AND ${NO_BLOCK('g.id')}
    AND NOT EXISTS (SELECT 1 FROM operational.mentorship h WHERE h.grootman_id = g.id AND h.member_id = k.member_id)
    AND NOT EXISTS (SELECT 1 FROM operational.grootman_matches z WHERE z.ask_id = k.id AND z.grootman_id = g.id)`;

/** GM-40 to GM-42, for an admin: the men who wait, the longest first, each with the grootmen who could walk with him. */
export async function waitingMen(admin: { accountId: string; role: string }): Promise<Waiting[]> {
  const op = getPool('operational');
  const asks = (await op.query(
    `SELECT k.id, k.member_id, a.handle, k.captured_at, k.language, p.shown_province AS province, g.handle AS offered, x.captured_at AS offered_at, x.grootman_id
       FROM operational.grootman_asks k JOIN operational.accounts a ON a.id = k.member_id LEFT JOIN operational.profiles p ON p.account_id = a.id
       LEFT JOIN operational.grootman_matches x ON x.ask_id = k.id AND x.closed_at IS NULL LEFT JOIN operational.accounts g ON g.id = x.grootman_id
      WHERE k.closed_at IS NULL AND a.deletion_requested_at IS NULL ORDER BY k.captured_at LIMIT 50`)).rows;
  const open = asks.filter((k) => !k.offered).map((k) => k.id);
  const free = open.length ? (await op.query(
    `SELECT k.id AS ask, g.* FROM operational.grootman_asks k JOIN (${FREE}) g ON ${FITS} WHERE k.id = ANY($1) AND g.taken < g.room ORDER BY g.taken, g.handle`, [open])).rows : [];
  await recordStaffRead(admin, [...asks.flatMap((k) => [k.member_id, k.grootman_id]), ...free.map((f) => f.id)], 'grootman_match');
  return asks.map((k) => ({
    askId: k.id, handle: k.handle, at: k.captured_at.toISOString(), language: k.language, province: k.province,
    offer: k.offered ? { handle: k.offered, at: k.offered_at.toISOString() } : null,
    free: free.filter((f) => f.ask === k.id).map((f) => ({ handle: f.handle, places: `${f.taken} of ${f.room}`, languages: f.languages, province: f.province, speaksIt: !!k.language && f.languages.includes(k.language) }))
      .sort((a, b) => Number(b.speaksIt) - Number(a.speaksIt))
  }));
}
export const menWaiting = async (): Promise<number> => (await getPool('operational').query(
  `SELECT count(*)::int AS n FROM operational.grootman_asks k JOIN operational.accounts a ON a.id = k.member_id AND a.deletion_requested_at IS NULL
    WHERE k.closed_at IS NULL AND NOT EXISTS (SELECT 1 FROM operational.grootman_matches x WHERE x.ask_id = k.id AND x.closed_at IS NULL)`)).rows[0].n;

/** The admin's choice. Every rule is checked again here, in turn, so a page left open can't break one. */
export async function suggest(admin: string, askId: string, grootman: string): Promise<boolean> {
  const r = await inTurn(async (c) => (await c.query(
    `INSERT INTO operational.grootman_matches (ask_id, grootman_id, suggested_by)
     SELECT k.id, g.id, $3 FROM operational.grootman_asks k JOIN operational.accounts a ON a.id = k.member_id AND a.deletion_requested_at IS NULL JOIN (${FREE}) g ON ${FITS}
      WHERE k.id = $1 AND k.closed_at IS NULL AND g.handle = $2 AND g.taken < g.room ON CONFLICT (ask_id) WHERE closed_at IS NULL DO NOTHING
     RETURNING grootman_id, (SELECT member_id FROM operational.grootman_asks WHERE id = $1) AS member_id`, [askId, grootman, admin])).rows[0]);
  if (!r) return false;
  await auditEvent(admin, 'grootman.suggested', { askId });
  tell(r.member_id, 'grootOffer', lines.grootOffer()); tell(r.grootman_id, 'grootOfferHis', lines.grootOfferHis());
  return true;
}

/** A suggestion nobody answers: the admin takes it back, and the man waits for another. Neither is told; neither did anything. */
export async function withdraw(admin: string, askId: string): Promise<boolean> {
  const done = await inTurn(async (c) => !!(await c.query('UPDATE operational.grootman_matches SET closed_at = now() WHERE ask_id = $1 AND closed_at IS NULL', [askId])).rowCount); // F467: in turn, so a yes on its way can't still pair them
  if (done) await auditEvent(admin, 'grootman.suggestion_withdrawn', { askId });
  return done;
}

/**
 * F467 — inside the change that makes him leave: the offer he was in ends, so it doesn't go on taking one of the grootman's places where nobody
 * can see it. His ask stays, and with it his spot in the line if he keeps his account. Call the function it gives back once that change is saved.
 */
export async function leaveOffer(c: PoolClient, memberId: string): Promise<() => void> {
  await c.query(LOCK);
  const { rows } = await c.query(`UPDATE operational.grootman_matches x SET closed_at = now() FROM operational.grootman_asks k WHERE k.id = x.ask_id AND k.member_id = $1 AND x.closed_at IS NULL RETURNING x.grootman_id, x.grootman_yes_at`, [memberId]);
  return () => { for (const r of rows) if (r.grootman_yes_at) tell(r.grootman_id, 'grootNoMatch', lines.grootNoMatch()); };
}
/** F467 — inside the change that gives a grootman a staff role: the men he was only asked about go back in the line. The men he walks with stay his. */
export async function noNewMen(q: (text: string, values: unknown[]) => Promise<QueryResult>, grootmanId: string): Promise<() => void> {
  await q(LOCK, []);
  const { rows } = await q(`UPDATE operational.grootman_matches x SET closed_at = now() FROM operational.grootman_asks k WHERE k.id = x.ask_id AND x.grootman_id = $1 AND x.closed_at IS NULL RETURNING k.member_id`, [grootmanId]);
  return () => { for (const r of rows) tell(r.member_id, 'grootStillLooking', lines.grootStillLooking()); };
}

/** his own asks and answers, for his copy of his data (s23). Another man's handle is there only where they were both asked. */
export async function matchExport(accountId: string) {
  const op = getPool('operational');
  const asks = (await op.query('SELECT captured_at AS "askedAt", language, closed_at AS "closedAt", closed_as AS "closedAs" FROM operational.grootman_asks WHERE member_id = $1 ORDER BY captured_at', [accountId])).rows;
  const offers = (await op.query(
    `SELECT x.captured_at AS "at", CASE WHEN k.member_id = $1 THEN 'he could walk with you' ELSE 'you could walk with him' END AS what, x.closed_at AS "closedAt",
            CASE WHEN k.member_id = $1 THEN g.handle ELSE m.handle END AS "with", CASE WHEN k.member_id = $1 THEN x.member_yes_at ELSE x.grootman_yes_at END AS "youSaidYesAt"
       FROM operational.grootman_matches x JOIN operational.grootman_asks k ON k.id = x.ask_id JOIN operational.accounts m ON m.id = k.member_id JOIN operational.accounts g ON g.id = x.grootman_id
      WHERE k.member_id = $1 OR x.grootman_id = $1 ORDER BY x.captured_at`, [accountId])).rows;
  return { asks, offers };
}
