/**
 * L433 — Grootman (mentorship) and goal co-signing. A grootman is authorised by a mentorship row (there is no
 * 'grootman' role). A goal is shared only with the man's explicit consent, which the database enforces (0045 trigger);
 * the words are field-encrypted. The grootman sees ONLY the goals his men chose to share, never a journal, a check-in,
 * or anything else. He can co-sign, suggest one line or step aside; he can never edit or block a goal (spec §3.2).
 */
import { getPool } from './db';
import { paused } from './grootman-pause';
import { encryptField, decryptField } from './crypto';
import { auditEvent } from './audit';
import { wordings } from './consent-wording';
import { lines, notify } from './notifications';
import { NEWS, newsOf, type GoalNews, type NewsRow } from './goal-news';

export interface Mentee { mentorshipId: string; handle: string; since: string; sharedGoals: number; toCosign: number; lastSharedAt: string | null }
export interface SharedGoal {
  shareId: string; mentorshipId: string; memberHandle: string; title: string; step: string; daysShowedUp: number;
  createdAt: string; cosignedAt: string | null; declinedAt: string | null; tweak: string | null;
  /** the grootman who has it, or null once they are no longer paired */
  by: string | null;
  /** F440 (GM-22): what he showed since, by his own press */
  news: GoalNews | null;
}
export type ShareResult = { ok: true; shareId: string } | { ok: false; reason: 'no_grootman' | 'consent' | 'empty' | 'passed' };

/** His grootman's handle and the day they were paired, if he has an active one. */
export async function myGrootman(memberId: string): Promise<{ handle: string; since: string } | null> {
  const r = await getPool('operational').query(
    `SELECT a.handle, m.created FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.grootman_id
      WHERE m.member_id = $1 AND m.status = 'active' ORDER BY m.created LIMIT 1`, [memberId]);
  return r.rows[0] ? { handle: r.rows[0].handle, since: new Date(r.rows[0].created).toISOString() } : null;
}

/** The men this grootman walks beside, each with how many goals they've shared and how many still need co-signing. */
export async function myMen(grootmanId: string): Promise<Mentee[]> {
  const r = await getPool('operational').query(
    `SELECT m.id AS mentorship_id, a.handle, m.created AS since,
            count(s.id)::int AS shared,
            count(s.id) FILTER (WHERE s.answered_at IS NULL)::int AS to_cosign,
            max(s.created) AS last_shared
       FROM operational.mentorship m
       JOIN operational.accounts a ON a.id = m.member_id
       LEFT JOIN operational.goal_shares s ON s.mentorship_id = m.id AND s.declined_at IS NULL
      WHERE m.grootman_id = $1 AND m.status = 'active'
      GROUP BY m.id, a.handle ORDER BY a.handle`, [grootmanId]);
  return r.rows.map((x: { mentorship_id: string; handle: string; since: Date; shared: number; to_cosign: number; last_shared: Date | null }) => ({
    mentorshipId: x.mentorship_id, handle: x.handle, since: x.since.toISOString(), sharedGoals: x.shared, toCosign: x.to_cosign,
    lastSharedAt: x.last_shared ? x.last_shared.toISOString() : null
  }));
}

type Row = { id: string; mentorship_id: string; handle: string; by: string | null; title_enc: Buffer; step_enc: Buffer; days_showed_up: number; created: Date; cosigned_at: Date | null; declined_at: Date | null; tweak_enc: Buffer | null } & NewsRow;
const SHARES = `SELECT s.id, s.mentorship_id, a.handle, CASE WHEN m.status = 'active' THEN g.handle END AS by, s.title_enc, s.step_enc, s.days_showed_up, s.created, s.cosigned_at, s.declined_at, s.tweak_enc, ${NEWS}
       FROM operational.goal_shares s
       JOIN operational.mentorship m ON m.id = s.mentorship_id
       JOIN operational.accounts a ON a.id = s.member_id
       JOIN operational.accounts g ON g.id = m.grootman_id`;
const shareOf = (x: Row): SharedGoal => ({
  shareId: x.id, mentorshipId: x.mentorship_id, memberHandle: x.handle, title: decryptField(x.title_enc), step: decryptField(x.step_enc),
  daysShowedUp: x.days_showed_up, createdAt: x.created.toISOString(), cosignedAt: x.cosigned_at?.toISOString() ?? null,
  declinedAt: x.declined_at?.toISOString() ?? null, tweak: x.tweak_enc ? decryptField(x.tweak_enc) : null, by: x.by, news: newsOf(x)
});

/** GM-19: every goal his men have shared with him, the unanswered first. Authorised by the mentorship: only HIS men's shares.
 *  One he passed on is gone from his lists. */
export async function sharedForGrootman(grootmanId: string): Promise<SharedGoal[]> {
  const r = await getPool('operational').query<Row>(
    `${SHARES} WHERE m.grootman_id = $1 AND m.status = 'active' AND NOT ${paused('$1::uuid')} AND s.declined_at IS NULL
      ORDER BY s.cosigned_at IS NOT NULL, s.tweak_enc IS NOT NULL, s.created DESC LIMIT 100`, [grootmanId]);
  return r.rows.map(shareOf);
}

/** One mentee's shared goals, for the grootman's co-sign screen. Authorised: the mentorship must be his. */
export async function menteeShares(grootmanId: string, mentorshipId: string): Promise<{ handle: string | null; shares: SharedGoal[] } | null> {
  const m = (await getPool('operational').query(
    `SELECT a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id
      WHERE m.id = $1 AND m.grootman_id = $2 AND m.status = 'active' AND NOT ${paused('$2::uuid')}`, [mentorshipId, grootmanId])).rows[0];
  if (!m) return null;
  const r = await getPool('operational').query<Row>(`${SHARES} WHERE s.mentorship_id = $1 ORDER BY s.cosigned_at IS NOT NULL, s.created DESC`, [mentorshipId]);
  return { handle: m.handle, shares: r.rows.map(shareOf) };
}

/** The man's own view: what he has shared, with whom, and the answer. */
export async function mySharedGoals(memberId: string): Promise<SharedGoal[]> {
  const r = await getPool('operational').query<Row>(`${SHARES} WHERE s.member_id = $1 ORDER BY s.created DESC`, [memberId]);
  return r.rows.map(shareOf);
}

/** F365 (GM-32): one pairing of his that has ended. `again`: they walk together once more. Null: not his, or no such pairing. No reason is stored, so none can be told. */
export async function endedPair(grootmanId: string, mentorshipId: string): Promise<{ handle: string; again: boolean; men: number } | null> {
  if (!/^[0-9a-f-]{36}$/i.test(mentorshipId)) return null;
  const r = (await getPool('operational').query(
    `SELECT a.handle, m.status = 'active' AS again, (SELECT count(*)::int FROM operational.mentorship x WHERE x.grootman_id = $1 AND x.status = 'active') AS men
       FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id AND a.deletion_requested_at IS NULL WHERE m.id::text = lower($2) AND m.grootman_id = $1`, [grootmanId, mentorshipId])).rows[0];
  return r ?? null;
}

/** His own grootman data for a POPIA s23 access export: who mentors him, who he mentors, and the goals he has shared
 *  (his own words, decrypted). rights.ts folds this into the full export. */
export async function grootmanExport(accountId: string): Promise<{ grootman: string | null; mentees: { handle: string; status: string }[]; sharedGoals: (Omit<SharedGoal, 'memberHandle' | 'shareId' | 'mentorshipId' | 'by' | 'news'> & { shownSince?: GoalNews })[]; answersGiven: { to: string; answer: 'cosigned' | 'declined' | null; answeredAt: string; suggestion: string | null }[] }> {
  const op = getPool('operational');
  const g = (await op.query(
    `SELECT a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.grootman_id WHERE m.member_id = $1 AND m.status = 'active' LIMIT 1`, [accountId])).rows[0];
  const mentees = (await op.query(
    `SELECT a.handle, m.status FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id WHERE m.grootman_id = $1 ORDER BY a.handle`, [accountId])).rows;
  const shares = await mySharedGoals(accountId);
  // what he answered his men, in his own words; their goals are theirs and are not in his copy
  const given = (await op.query<Row & { answered_at: Date }>(
    `SELECT a.handle, s.cosigned_at, s.declined_at, s.answered_at, s.tweak_enc FROM operational.goal_shares s
       JOIN operational.mentorship m ON m.id = s.mentorship_id JOIN operational.accounts a ON a.id = s.member_id
      WHERE m.grootman_id = $1 AND s.answered_at IS NOT NULL ORDER BY s.answered_at`, [accountId])).rows;
  return {
    grootman: g ? g.handle : null,
    mentees: mentees.map((x: { handle: string; status: string }) => ({ handle: x.handle, status: x.status })),
    sharedGoals: shares.map(({ title, step, daysShowedUp, createdAt, cosignedAt, declinedAt, tweak, news }) => ({ title, step, daysShowedUp, createdAt, cosignedAt, declinedAt, tweak, ...(news ? { shownSince: news } : {}) })),
    answersGiven: given.map((x) => ({ to: x.handle, answer: x.cosigned_at ? 'cosigned' : x.declined_at ? 'declined' : null, answeredAt: x.answered_at.toISOString(), suggestion: x.tweak_enc ? decryptField(x.tweak_enc) : null }))
  };
}

/** Share one goal with his grootman, only with his yes. Consent is written first; the share points at it, in one
 *  transaction. The database refuses the share without the consent (0045), so this can never skip it. */
export async function shareGoal(memberId: string, g: { title: string; step: string; daysShowedUp: number; consented: boolean }): Promise<ShareResult> {
  const title = g.title.trim(), step = g.step.trim();
  if (!title || !step) return { ok: false, reason: 'empty' };
  if (!g.consented) return { ok: false, reason: 'consent' };
  const word = wordings().get('grootman_share')!;
  const client = await getPool('operational').connect();
  let shareId = '';
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('grootman:' || $1::text))`, [memberId]);
    const men = await client.query(
      `SELECT id, grootman_id, (SELECT handle FROM operational.accounts WHERE id = $1) AS me FROM operational.mentorship WHERE member_id = $1 AND status = 'active' ORDER BY created LIMIT 1`, [memberId]);
    if (!men.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'no_grootman' }; }
    // idempotent: the same goal (by title) is not shared twice — return the share he already has (title_enc has a random
    // IV, so a decrypt-compare, not a ciphertext match)
    const existing = await client.query(`SELECT id, mentorship_id, declined_at, title_enc FROM operational.goal_shares WHERE member_id = $1`, [memberId]);
    const dupe = existing.rows.find((x: { title_enc: Buffer }) => decryptField(x.title_enc) === title) as { id: string; mentorship_id: string; declined_at: Date | null } | undefined;
    if (dupe && dupe.mentorship_id === men.rows[0].id) {
      await client.query('ROLLBACK'); // nothing was written
      return dupe.declined_at ? { ok: false, reason: 'passed' } : { ok: true, shareId: dupe.id };
    }
    if (dupe) await client.query(`DELETE FROM operational.goal_shares WHERE id = $1`, [dupe.id]); // a grootman he no longer has: this one takes its place
    await client.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`, [word.version, word.purpose, word.wording]);
    const c = await client.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'grootman_share', true, $2) RETURNING id`, [memberId, word.version]);
    const s = await client.query(
      `INSERT INTO operational.goal_shares (mentorship_id, member_id, consent_record_id, title_enc, step_enc, days_showed_up)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [men.rows[0].id, memberId, c.rows[0].id, encryptField(title), encryptField(step), Math.max(0, Math.floor(g.daysShowedUp))]);
    shareId = s.rows[0].id;
    await client.query('COMMIT');
    void notify(men.rows[0].grootman_id, 'Mentions', lines.backAsked(men.rows[0].me), null, 'grootAsked', memberId).catch(() => {});
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  return { ok: true, shareId };
}

/** Stop sharing a goal: the server copy is deleted, and the withdrawal is recorded (s11(2)(b)). Only his own share. */
export async function stopSharing(memberId: string, shareId: string): Promise<boolean> {
  const word = wordings().get('grootman_share')!;
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    const gone = await client.query(`DELETE FROM operational.goal_shares WHERE id = $1 AND member_id = $2`, [shareId, memberId]);
    if (!gone.rowCount) { await client.query('ROLLBACK'); return false; }
    await client.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`, [word.version, word.purpose, word.wording]);
    await client.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'grootman_share', false, $2)`, [memberId, word.version]);
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  return true;
}

export type ShareAnswer = { as: 'cosigned' } | { as: 'declined' } | { as: 'tweak'; line: string };

/** N117, GM-20, GM-21: the grootman's one answer to a goal one of HIS men shared. He co-signs, suggests one line (he may still
 *  co-sign after it), or steps aside. A co-sign or a pass is final. He can never edit or stop the goal. The man is told. */
export async function answerShare(grootmanId: string, shareId: string, a: ShareAnswer): Promise<{ ok: true } | { ok: false; reason: 'empty' | 'not_found' | 'answered' }> {
  const line = a.as === 'tweak' ? a.line.replace(/\s+/g, ' ').trim().slice(0, 300) : null;
  if (line === '') return { ok: false, reason: 'empty' };
  const op = getPool('operational');
  const r = await op.query(
    `UPDATE operational.goal_shares s SET answered_at = now(), cosigned_at = CASE WHEN $3 = 'cosigned' THEN now() ELSE s.cosigned_at END,
            declined_at = CASE WHEN $3 = 'declined' THEN now() END, tweak_enc = coalesce($4, s.tweak_enc)
       FROM operational.mentorship m
      WHERE s.id = $1 AND s.mentorship_id = m.id AND m.grootman_id = $2 AND m.status = 'active'
        AND NOT ${paused('$2::uuid')} AND s.declined_at IS NULL AND ($3 = 'tweak' OR s.cosigned_at IS NULL) AND ($3 = 'cosigned' OR s.tweak_enc IS NULL)
      RETURNING s.member_id, (SELECT handle FROM operational.accounts WHERE id = $2) AS handle`,
    [shareId, grootmanId, a.as, line ? encryptField(line) : null]);
  if (!r.rowCount) {
    const his = await op.query(`SELECT 1 FROM operational.goal_shares s, operational.mentorship m WHERE s.id = $1 AND s.mentorship_id = m.id AND m.grootman_id = $2 AND m.status = 'active' AND NOT ${paused('$2::uuid')}`, [shareId, grootmanId]);
    return { ok: false, reason: his.rowCount ? 'answered' : 'not_found' };
  }
  await auditEvent(grootmanId, a.as === 'cosigned' ? 'goal.cosigned' : 'goal.answered', {}); // a state change, no content
  const { member_id, handle } = r.rows[0];
  void notify(member_id, 'Mentions', a.as === 'cosigned' ? lines.backed(handle) : a.as === 'tweak' ? lines.backTweak(handle) : lines.backPassed(handle), null, 'backAnswer').catch(() => {});
  return { ok: true };
}
