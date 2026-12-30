/**
 * L433 — Grootman (mentorship) and goal co-signing. A grootman is authorised by a mentorship row (there is no
 * 'grootman' role). A goal is shared only with the man's explicit consent, which the database enforces (0045 trigger);
 * the words are field-encrypted. The grootman sees ONLY the goals his men chose to share, never a journal, a check-in,
 * or anything else. He can co-sign or suggest one line; he can never edit or block a goal (spec §3.2).
 */
import { getPool } from './db';
import { encryptField, decryptField } from './crypto';
import { auditEvent } from './audit';
import { wordings } from './consent-wording';
import { clearEndedGoal, endedOf } from './ended-shares';

export interface Mentee { mentorshipId: string; handle: string; sharedGoals: number; toCosign: number; lastSharedAt: string | null }
export interface SharedGoal {
  shareId: string; memberHandle: string; title: string; step: string; daysShowedUp: number;
  createdAt: string; cosignedAt: string | null; tweak: string | null;
}
export type ShareResult = { ok: true; shareId: string } | { ok: false; reason: 'no_grootman' | 'consent' | 'empty' | 'deleting' };

/** L830 (operator, 1 and 8 Dec: "Stop sharing at once", "Grootman deleting too"): on a mentorship row `m`, neither man has asked for
 *  his account to be deleted. The copies themselves go with the request (0180); this also covers one asked for before that. */
const BOTH_STAY = `NOT EXISTS (SELECT 1 FROM operational.accounts gone WHERE gone.id IN (m.member_id, m.grootman_id) AND gone.deletion_requested_at IS NOT NULL)`;
/** the same for the grootman alone: what the man himself sees of him */
const HE_STAYS = `NOT EXISTS (SELECT 1 FROM operational.accounts gone WHERE gone.id = m.grootman_id AND gone.deletion_requested_at IS NOT NULL)`;

/** His grootman's handle, if he has an active one. */
export async function myGrootman(memberId: string): Promise<{ handle: string } | null> {
  const r = await getPool('operational').query(
    `SELECT a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.grootman_id
      WHERE m.member_id = $1 AND m.status = 'active' AND ${HE_STAYS} ORDER BY m.created LIMIT 1`, [memberId]);
  return r.rows[0] ? { handle: r.rows[0].handle } : null;
}

/** The men this grootman walks beside, each with how many goals they've shared and how many still need co-signing. */
export async function myMen(grootmanId: string): Promise<Mentee[]> {
  const r = await getPool('operational').query(
    `SELECT m.id AS mentorship_id, a.handle,
            count(s.id)::int AS shared,
            count(s.id) FILTER (WHERE s.cosigned_at IS NULL)::int AS to_cosign,
            max(s.created) AS last_shared
       FROM operational.mentorship m
       JOIN operational.accounts a ON a.id = m.member_id
       LEFT JOIN operational.goal_shares s ON s.mentorship_id = m.id
      WHERE m.grootman_id = $1 AND m.status = 'active' AND ${BOTH_STAY}
      GROUP BY m.id, a.handle ORDER BY a.handle`, [grootmanId]);
  return r.rows.map((x: { mentorship_id: string; handle: string; shared: number; to_cosign: number; last_shared: Date | null }) => ({
    mentorshipId: x.mentorship_id, handle: x.handle, sharedGoals: x.shared, toCosign: x.to_cosign,
    lastSharedAt: x.last_shared ? x.last_shared.toISOString() : null
  }));
}

/** Every goal his men have shared with him, decrypted. Authorised by the mentorship: only HIS men's shares. */
export async function sharedForGrootman(grootmanId: string): Promise<SharedGoal[]> {
  const r = await getPool('operational').query(
    `SELECT s.id, a.handle, s.title_enc, s.step_enc, s.days_showed_up, s.created, s.cosigned_at, s.tweak_enc
       FROM operational.goal_shares s
       JOIN operational.mentorship m ON m.id = s.mentorship_id
       JOIN operational.accounts a ON a.id = s.member_id
      WHERE m.grootman_id = $1 AND m.status = 'active' AND ${BOTH_STAY}
      ORDER BY s.cosigned_at IS NOT NULL, s.created DESC`, [grootmanId]);
  return r.rows.map((x: { id: string; handle: string; title_enc: Buffer; step_enc: Buffer; days_showed_up: number; created: Date; cosigned_at: Date | null; tweak_enc: Buffer | null }) => ({
    shareId: x.id, memberHandle: x.handle, title: decryptField(x.title_enc), step: decryptField(x.step_enc),
    daysShowedUp: x.days_showed_up, createdAt: x.created.toISOString(),
    cosignedAt: x.cosigned_at ? x.cosigned_at.toISOString() : null, tweak: x.tweak_enc ? decryptField(x.tweak_enc) : null
  }));
}

/** One mentee's shared goals, for the grootman's co-sign screen. Authorised: the mentorship must be his. */
export async function menteeShares(grootmanId: string, mentorshipId: string): Promise<{ handle: string | null; shares: SharedGoal[] } | null> {
  const m = (await getPool('operational').query(
    `SELECT a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id
      WHERE m.id = $1 AND m.grootman_id = $2 AND m.status = 'active' AND ${BOTH_STAY}`, [mentorshipId, grootmanId])).rows[0];
  if (!m) return null;
  const r = await getPool('operational').query(
    `SELECT s.id, a.handle, s.title_enc, s.step_enc, s.days_showed_up, s.created, s.cosigned_at, s.tweak_enc
       FROM operational.goal_shares s JOIN operational.accounts a ON a.id = s.member_id
      WHERE s.mentorship_id = $1 ORDER BY s.cosigned_at IS NOT NULL, s.created DESC`, [mentorshipId]);
  return {
    handle: m.handle,
    shares: r.rows.map((x: { id: string; handle: string; title_enc: Buffer; step_enc: Buffer; days_showed_up: number; created: Date; cosigned_at: Date | null; tweak_enc: Buffer | null }) => ({
      shareId: x.id, memberHandle: x.handle, title: decryptField(x.title_enc), step: decryptField(x.step_enc),
      daysShowedUp: x.days_showed_up, createdAt: x.created.toISOString(),
      cosignedAt: x.cosigned_at ? x.cosigned_at.toISOString() : null, tweak: x.tweak_enc ? decryptField(x.tweak_enc) : null
    }))
  };
}

/** The man's own view: what he has shared, and whether his grootman co-signed or suggested a tweak. L835: a share that ended
 *  without him says only that, whatever ended it. */
export async function mySharedGoals(memberId: string): Promise<(SharedGoal & { ended: boolean })[]> {
  const r = await getPool('operational').query(
    `SELECT s.id, a.handle, s.title_enc, s.step_enc, s.days_showed_up, s.created, s.cosigned_at, s.tweak_enc, (m.status = 'active' AND ${HE_STAYS}) AS live
       FROM operational.goal_shares s JOIN operational.accounts a ON a.id = s.member_id JOIN operational.mentorship m ON m.id = s.mentorship_id
      WHERE s.member_id = $1`, [memberId]);
  const over = (shareId: string, title: string, at: Date) => ({ shareId, memberHandle: '', title, step: '', daysShowedUp: 0, createdAt: at.toISOString(), cosignedAt: null, tweak: null, ended: true });
  const shares = r.rows.map((x: { id: string; handle: string; title_enc: Buffer; step_enc: Buffer; days_showed_up: number; created: Date; cosigned_at: Date | null; tweak_enc: Buffer | null; live: boolean }) => !x.live ? over(x.id, decryptField(x.title_enc), x.created) : ({
    ended: false, shareId: x.id, memberHandle: x.handle, title: decryptField(x.title_enc), step: decryptField(x.step_enc),
    daysShowedUp: x.days_showed_up, createdAt: x.created.toISOString(),
    cosignedAt: x.cosigned_at ? x.cosigned_at.toISOString() : null, tweak: x.tweak_enc ? decryptField(x.tweak_enc) : null
  }));
  return [...shares, ...(await endedOf(memberId, 'goal')).map((e) => over(e.id, e.title, e.at))].sort((x, y) => y.createdAt.localeCompare(x.createdAt));
}

/** His own grootman data for a POPIA s23 access export: who mentors him, who he mentors, and the goals he has shared
 *  (his own words, decrypted). rights.ts folds this into the full export. */
export async function grootmanExport(accountId: string): Promise<{ grootman: string | null; mentees: { handle: string; status: string }[]; sharedGoals: (Omit<SharedGoal, 'memberHandle' | 'shareId'> | { title: string; createdAt: string; noLongerShared: true })[] }> {
  const op = getPool('operational');
  const g = (await op.query(
    `SELECT a.handle FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.grootman_id WHERE m.member_id = $1 AND m.status = 'active' AND ${HE_STAYS} LIMIT 1`, [accountId])).rows[0];
  const mentees = (await op.query(
    `SELECT a.handle, m.status FROM operational.mentorship m JOIN operational.accounts a ON a.id = m.member_id WHERE m.grootman_id = $1 ORDER BY a.handle`, [accountId])).rows;
  const shares = await mySharedGoals(accountId);
  return {
    grootman: g ? g.handle : null,
    mentees: mentees.map((x: { handle: string; status: string }) => ({ handle: x.handle, status: x.status })),
    sharedGoals: shares.map(({ title, step, daysShowedUp, createdAt, cosignedAt, tweak, ended }) => (ended ? { title, createdAt, noLongerShared: true as const } : { title, step, daysShowedUp, createdAt, cosignedAt, tweak }))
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
    // L830 ("Refuse new shares"): both men's rows are held first, so a deletion asked for at this moment either comes before (and
    // is seen below) or waits and takes this share away with the rest
    await client.query(
      `SELECT 1 FROM operational.accounts WHERE id = $1 OR id IN (SELECT grootman_id FROM operational.mentorship WHERE member_id = $1 AND status = 'active') ORDER BY id FOR SHARE`, [memberId]);
    const leaving = await client.query(
      `SELECT 1 FROM operational.accounts WHERE id = $1 AND deletion_requested_at IS NOT NULL`, [memberId]);
    if (leaving.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'deleting' }; }
    const men = await client.query(
      `SELECT m.id FROM operational.mentorship m WHERE m.member_id = $1 AND m.status = 'active' AND ${HE_STAYS} ORDER BY m.created LIMIT 1`, [memberId]);
    if (!men.rowCount) { await client.query('ROLLBACK'); return { ok: false, reason: 'no_grootman' }; }
    // idempotent: the same goal (by title) is not shared twice — return the share he already has (title_enc has a random
    // IV, so a decrypt-compare, not a ciphertext match)
    const existing = await client.query(`SELECT s.id, s.title_enc, m.status = 'active' AS live FROM operational.goal_shares s JOIN operational.mentorship m ON m.id = s.mentorship_id WHERE s.member_id = $1`, [memberId]);
    const same = existing.rows.filter((x: { title_enc: Buffer }) => decryptField(x.title_enc) === title) as { id: string; live: boolean }[];
    // L835: this share takes the place of one that ended
    await client.query(`DELETE FROM operational.goal_shares WHERE id = ANY($1)`, [same.filter((x) => !x.live).map((x) => x.id)]);
    await clearEndedGoal(client, memberId, title);
    const dupe = same.find((x) => x.live);
    if (dupe) { await client.query('COMMIT'); return { ok: true, shareId: dupe.id }; }
    await client.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`, [word.version, word.purpose, word.wording]);
    const c = await client.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'grootman_share', true, $2) RETURNING id`, [memberId, word.version]);
    const s = await client.query(
      `INSERT INTO operational.goal_shares (mentorship_id, member_id, consent_record_id, title_enc, step_enc, days_showed_up)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [men.rows[0].id, memberId, c.rows[0].id, encryptField(title), encryptField(step), Math.max(0, Math.floor(g.daysShowedUp))]);
    shareId = s.rows[0].id;
    await client.query('COMMIT');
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
    await client.query(`SELECT 1 FROM operational.accounts WHERE id = $1 FOR SHARE`, [memberId]); // L830: in the same order as his deletion, so the two never block each other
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

/** The grootman co-signs a shared goal. Only a goal one of his men shared with him. */
export async function coSign(grootmanId: string, shareId: string): Promise<boolean> {
  const r = await getPool('operational').query(
    `UPDATE operational.goal_shares s SET cosigned_at = now()
      FROM operational.mentorship m
     WHERE s.id = $1 AND s.mentorship_id = m.id AND m.grootman_id = $2 AND m.status = 'active' AND ${BOTH_STAY} AND s.cosigned_at IS NULL`,
    [shareId, grootmanId]);
  if (r.rowCount) await auditEvent(grootmanId, 'goal.cosigned', {}); // a state change, no content
  return !!r.rowCount;
}

/** The grootman suggests one line. He can never edit or block the goal. */
export async function suggestTweak(grootmanId: string, shareId: string, tweak: string): Promise<boolean> {
  const line = tweak.trim();
  if (!line) return false;
  const r = await getPool('operational').query(
    `UPDATE operational.goal_shares s SET tweak_enc = $3
      FROM operational.mentorship m
     WHERE s.id = $1 AND s.mentorship_id = m.id AND m.grootman_id = $2 AND m.status = 'active' AND ${BOTH_STAY}`,
    [shareId, grootmanId, encryptField(line.slice(0, 300))]);
  return !!r.rowCount;
}
