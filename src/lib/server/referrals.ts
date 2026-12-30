import { getPool } from './db';
import { auditEvent } from './audit';
import { bookable } from './expert-pause';
import { lines, notify } from './notifications';

/**
 * F222 (PR-33, PR-34) — a professional passes a man on to a colleague. OPERATIONAL store, migration 0142. The colleague learns nothing until the man says yes,
 * and then only his chosen name and who sent him. No reason or note: that would be health information, and the clinical store is not touched from here.
 * He still books himself, he can take his yes back, and he can pick anybody else.
 */
export const WORDING = 'referral-v0-2026-12-25'; // the words on /bookings/pass-on; a lawyer has not signed them. Change them, change this
export const SHOWN = 50; // on the page at once; one more is read, to know if there are others (F489)
const MOST_ASKS = 3; // per session, counting the ones taken back before he answered
const op = () => getPool('operational');

export type Asked = 'ok' | 'not_yours' | 'colleague' | 'already';
export async function askToPassOn(me: string, bookingId: string, colleague: string): Promise<Asked> {
  const b = (await op().query(`SELECT b.member_account_id::text AS member, (SELECT count(*)::int FROM operational.referrals r WHERE r.booking_id = b.id) AS asks FROM operational.bookings b WHERE b.id = $1 AND b.expert_account_id = $2 AND b.status = 'confirmed'`, [bookingId, me])).rows[0];
  if (!b) return 'not_yours';
  if (b.asks >= MOST_ASKS) return 'already';
  const to = (await op().query(`SELECT a.id FROM operational.accounts a WHERE lower(a.handle) = lower($1) AND a.id <> $2 AND a.id <> $3 AND ${bookable('a.id')}`, [colleague, me, b.member])).rows[0]?.id as string | undefined;
  if (!to) return 'colleague';
  const id = (await op().query(`INSERT INTO operational.referrals (booking_id, member_id, from_id, to_id) VALUES ($1, $2, $3, $4) ON CONFLICT DO NOTHING RETURNING id`, [bookingId, b.member, me, to])).rows[0]?.id as string | undefined;
  if (!id) return 'already';
  await auditEvent(me, 'referral.asked', { referralId: id });
  void notify(b.member, 'Mentions', lines.passOnAsked(), id, 'pass_on', me);
  return 'ok';
}

const HIS = `SELECT r.id, r.status, f.handle AS "from", t.handle AS "to", r.asked_at AS at, ${bookable('t.id')} AS bookable FROM operational.referrals r
  JOIN operational.accounts f ON f.id = r.from_id JOIN operational.accounts t ON t.id = r.to_id WHERE r.member_id = $1`;
export interface His { id: string; status: 'waiting' | 'agreed' | 'refused' | 'closed'; from: string; to: string; at: Date; bookable: boolean }
export async function hisPassOn(member: string, id: string): Promise<His | null> { return (await op().query(`${HIS} AND r.id = $2`, [member, id])).rows[0] ?? null; }

/** His answer. A yes only while the colleague can be booked; a no at any time, also after a yes: from then on the colleague does not see him here. */
export async function answerPassOn(member: string, id: string, yes: boolean): Promise<'ok' | 'gone' | 'not_now'> {
  const r = yes
    ? await op().query(`UPDATE operational.referrals r SET status = 'agreed', answered_at = now(), wording_version = $3 WHERE r.id = $1 AND r.member_id = $2 AND r.status = 'waiting' AND ${bookable('r.to_id')} RETURNING r.to_id::text AS "to"`, [id, member, WORDING])
    : await op().query(`UPDATE operational.referrals SET status = 'refused', answered_at = now() WHERE id = $1 AND member_id = $2 AND status IN ('waiting', 'agreed') RETURNING NULL AS "to"`, [id, member]);
  if (!r.rowCount) {
    const now = (await hisPassOn(member, id))?.status;
    return now === (yes ? 'agreed' : 'refused') ? 'ok' : yes && now === 'waiting' ? 'not_now' : 'gone'; // pressed twice is one answer
  }
  await auditEvent(member, yes ? 'referral.agreed' : 'referral.refused', { referralId: id });
  if (r.rows[0].to) void notify(r.rows[0].to, 'Mentions', lines.passedToYou(), id, 'passed_to_you');
  return 'ok';
}

/** PR-34. Status only: `booked` when he asked that colleague for a time after his yes and it still stands. The time itself is never shown. */
export type Where = 'waiting' | 'refused' | 'sent' | 'received' | 'booked' | 'closed';
export async function sentOn(me: string): Promise<{ id: string; memberId: string; man: string; to: string; at: Date; where: Where }[]> {
  return (await op().query(
    `SELECT r.id, r.member_id::text AS "memberId", m.handle AS man, t.handle AS "to", r.asked_at AS at, CASE WHEN r.status <> 'agreed' THEN r.status
       WHEN EXISTS (SELECT 1 FROM operational.bookings b WHERE b.member_account_id = r.member_id AND b.expert_account_id = r.to_id AND b.created_at >= r.answered_at AND b.status IN ('requested', 'confirmed')) THEN 'booked'
       WHEN r.opened_at IS NOT NULL THEN 'received' ELSE 'sent' END AS "where"
     FROM operational.referrals r JOIN operational.accounts m ON m.id = r.member_id JOIN operational.accounts t ON t.id = r.to_id WHERE r.from_id = $1 ORDER BY (r.status IN ('waiting', 'agreed')) DESC, r.asked_at DESC, r.id LIMIT ${SHOWN + 1}`, [me])).rows;
}
/** The colleague's side: only men who said yes. Reading it is what "received" means. */
export async function passedToMe(me: string): Promise<{ id: string; memberId: string; man: string; from: string; at: Date }[]> {
  const rows = (await op().query(`SELECT r.id, r.member_id::text AS "memberId", m.handle AS man, f.handle AS "from", r.answered_at AS at FROM operational.referrals r JOIN operational.accounts m ON m.id = r.member_id JOIN operational.accounts f ON f.id = r.from_id
    WHERE r.to_id = $1 AND r.status = 'agreed' ORDER BY r.answered_at DESC, r.id LIMIT ${SHOWN + 1}`, [me])).rows;
  const shown = rows.slice(0, SHOWN); // only these are on his page, so only these are "received"
  if (shown.length) await op().query(`UPDATE operational.referrals SET opened_at = now() WHERE to_id = $1 AND status = 'agreed' AND opened_at IS NULL AND id = ANY($2::uuid[])`, [me, shown.map((r) => r.id)]);
  return rows;
}
/** Either professional is done with it, or the first takes the question back. After this the colleague does not see the man here. */
export async function closePassOn(me: string, id: string): Promise<boolean> {
  const r = await op().query(`UPDATE operational.referrals SET status = 'closed' WHERE id = $1 AND ((from_id = $2 AND status IN ('waiting', 'agreed')) OR (to_id = $2 AND status = 'agreed'))`, [id, me]);
  if (r.rowCount) await auditEvent(me, 'referral.closed', { referralId: id });
  return !!r.rowCount;
}
/** The sessions he can pass on: confirmed, and not asked yet (or taken back before the man answered). */
export async function canPassOn(me: string): Promise<{ id: string; memberId: string; man: string; day: string; time: string; at: Date | null }[]> {
  return (await op().query(`SELECT b.id, b.member_account_id::text AS "memberId", a.handle AS man, b.day, b.time, b.starts_at AS at FROM operational.bookings b JOIN operational.accounts a ON a.id = b.member_account_id
    WHERE b.expert_account_id = $1 AND b.status = 'confirmed' AND NOT EXISTS (SELECT 1 FROM operational.referrals r WHERE r.booking_id = b.id AND (r.status <> 'closed' OR r.answered_at IS NOT NULL))
      AND (SELECT count(*) FROM operational.referrals r WHERE r.booking_id = b.id) < ${MOST_ASKS} ORDER BY b.starts_at DESC NULLS LAST, b.id LIMIT ${SHOWN + 1}`, [me])).rows;
}
/** s23: his own copy, whichever side of it he was on */
export async function passOnExport(account: string) {
  return (await op().query(`SELECT f.handle AS "from", t.handle AS "to", CASE WHEN r.member_id = $1 THEN 'you were asked' WHEN r.from_id = $1 THEN 'you asked' ELSE 'you were named' END AS "yourPart", r.status, r.asked_at AS "askedAt", r.answered_at AS "answeredAt", r.wording_version AS "wording"
    FROM operational.referrals r JOIN operational.accounts f ON f.id = r.from_id JOIN operational.accounts t ON t.id = r.to_id WHERE r.member_id = $1 OR r.from_id = $1 OR (r.to_id = $1 AND r.status = 'agreed') ORDER BY r.asked_at`, [account])).rows;
}
