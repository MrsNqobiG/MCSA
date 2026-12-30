import { randomUUID } from 'node:crypto';
import { getPool } from './db';
import { open, seal } from './crypto';
import { recordConsent } from './identity';
import { beforeDecrypt } from './decrypt-guard';
import { lines, notify } from './notifications';
import cfg from '../../../config/share-details.v0.json';

/**
 * F155 — N28 "Share my details with this professional" and ST-18 "Who can see my details" (operator, 25 Dec: "Build it that
 * way"). The only place MCSA takes a real name, and only if he wants to give it:
 *  - his real name and his area, nothing else, sealed together in the operational store, bound to their own row;
 *  - for one professional, on a live booking of his. That professional can open them only while the booking is confirmed and they are
 *    still verified; each opening goes through the decryption guard, which logs it first, and he sees it in his access log;
 *  - no other man, moderator or admin has a page that reads them, and no log or notice holds a word of them;
 *  - stopping deletes the copy and records his no in the same moment. So does the last live booking ending (migration 0090).
 * ⟦LAWYER-UNSIGNED⟧ the consent wording and how long a copy is kept.
 */
const WHAT = 'share.details';
export const MAX_LETTERS = cfg.maxLetters;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const clean = (s: string) => s.normalize('NFC').replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]+/gu, ' ').replace(/\s+/g, ' ').trim();
/** both accounts are there, and the professional is still one */
const PAIR = `JOIN operational.accounts a ON a.id = d.expert_account_id AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL
  JOIN operational.accounts m ON m.id = d.member_account_id AND m.deletion_requested_at IS NULL`;
const CONFIRMED = `EXISTS (SELECT 1 FROM operational.bookings b WHERE b.member_account_id = d.member_account_id AND b.expert_account_id = d.expert_account_id AND b.status = 'confirmed')`;

class Refused extends Error {}
export type ShareResult = { ok: true } | { ok: false; reason: 'consent' | 'empty' | 'too_long' | 'no_booking' };

/** Sharing again with the same professional replaces the copy. The yes and the copy land together or not at all. */
export async function shareDetails(memberId: string, input: { bookingId: string; name: string; area: string; /** F445 "Allow less": only this one, and the other box is never kept */ only?: 'name' | 'area'; consented: boolean }): Promise<ShareResult> {
  const name = input.only === 'area' ? '' : clean(input.name), area = input.only === 'name' ? '' : clean(input.area);
  if ((!name && input.only !== 'area') || (!area && input.only !== 'name')) return { ok: false, reason: 'empty' };
  if ([...name].length > MAX_LETTERS || [...area].length > MAX_LETTERS) return { ok: false, reason: 'too_long' };
  if (!input.consented) return { ok: false, reason: 'consent' };
  if (!UUID.test(input.bookingId)) return { ok: false, reason: 'no_booking' };
  let asker: string | undefined;
  const id = randomUUID(), sealed = seal(WHAT, id, JSON.stringify({ name, area }));
  try {
    await recordConsent(memberId, 'share_details', true, {}, async (client) => {
      // the booking is held while the copy is written, so a cancel at the same moment either stops this or takes the copy away
      const b = (await client.query(
        `SELECT b.expert_account_id AS pro FROM operational.bookings b JOIN operational.accounts a ON a.id = b.expert_account_id
          WHERE b.id = $1 AND b.member_account_id = $2 AND b.status IN ('requested', 'confirmed')
            AND a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL FOR SHARE OF b`, [input.bookingId, memberId])).rows[0];
      if (!b) throw new Refused();
      await client.query(`DELETE FROM operational.shared_details WHERE member_account_id = $1 AND expert_account_id = $2`, [memberId, b.pro]);
      await client.query(`INSERT INTO operational.shared_details (id, member_account_id, expert_account_id, details_enc) VALUES ($1, $2, $3, $4)`, [id, memberId, b.pro, sealed]);
      // F445: they asked, and this is his answer
      if ((await client.query(`UPDATE operational.detail_asks SET answered_at = now(), answer = 'shared' WHERE member_account_id = $1 AND expert_account_id = $2 AND answered_at IS NULL`, [memberId, b.pro])).rowCount) asker = b.pro;
    });
  } catch (e) {
    if (e instanceof Refused) return { ok: false, reason: 'no_booking' };
    throw e;
  }
  if (asker) void notify(asker, 'System', lines.detailsShared(), null, 'detailsShared').catch(() => {});
  return { ok: true };
}

export interface Shared { id: string; expertHandle: string; since: Date; canOpen: boolean }
/** ST-18: who has a copy. Never the words themselves: somebody may be looking over his shoulder. */
export async function mySharedDetails(memberId: string): Promise<Shared[]> {
  const { rows } = await getPool('operational').query(
    `SELECT d.id, a.handle AS "expertHandle", d.shared_at AS since, (a.role = 'expert' AND a.expert_status = 'verified' AND a.deletion_requested_at IS NULL AND ${CONFIRMED}) AS "canOpen"
       FROM operational.shared_details d JOIN operational.accounts a ON a.id = d.expert_account_id WHERE d.member_account_id = $1 ORDER BY d.shared_at DESC, d.id`, [memberId]);
  return rows as Shared[];
}

/** He stops: the copy is deleted and his no recorded, together. False: there is no such copy of his. */
export async function stopSharingDetails(memberId: string, id: string): Promise<boolean> {
  if (!UUID.test(id)) return false;
  try {
    await recordConsent(memberId, 'share_details', false, {}, async (client) => {
      if (!(await client.query(`DELETE FROM operational.shared_details WHERE id = $1 AND member_account_id = $2`, [id, memberId])).rowCount) throw new Refused();
    });
    return true;
  } catch (e) {
    if (e instanceof Refused) return false;
    throw e;
  }
}

/** The bookings on this professional's desk that have a copy they may open now. Ids only. */
export async function openableBookings(expertId: string): Promise<Set<string>> {
  const { rows } = await getPool('operational').query(
    `SELECT b.id FROM operational.shared_details d ${PAIR} JOIN operational.bookings b ON b.member_account_id = d.member_account_id AND b.expert_account_id = d.expert_account_id AND b.status = 'confirmed'
      WHERE d.expert_account_id = $1`, [expertId]);
  return new Set(rows.map((r) => r.id as string));
}

export type OpenResult = { ok: true; name: string; area: string; since: Date } | { ok: false; reason: 'none' | 'held' | 'lockdown' | 'paused' | 'try_later' };
const copyFor = async (expertId: string, bookingId: string) => (await getPool('operational').query(
  `SELECT d.id, d.member_account_id::text AS member, d.shared_at AS since, d.details_enc AS sealed FROM operational.shared_details d ${PAIR}
     JOIN operational.bookings b ON b.member_account_id = d.member_account_id AND b.expert_account_id = d.expert_account_id AND b.status = 'confirmed'
    WHERE b.id = $1 AND d.expert_account_id = $2`, [bookingId, expertId])).rows[0] as { id: string; member: string; since: Date; sealed: Buffer } | undefined;
/** F430 (PR-24): whose copy he may open for this booking. Opens nothing. */
export const detailsDoor = async (expertId: string, bookingId: string): Promise<string | null> => (UUID.test(bookingId) ? (await copyFor(expertId, bookingId))?.member ?? null : null);
/** The professional opens it: counted and logged before a word is shown. One answer for every "no". */
export async function openDetails(expertId: string, bookingId: string): Promise<OpenResult> {
  if (!UUID.test(bookingId)) return { ok: false, reason: 'none' };
  const first = await copyFor(expertId, bookingId);
  if (!first) return { ok: false, reason: 'none' };
  const d = await beforeDecrypt({ accountId: expertId, role: 'expert' }, { kind: 'details', subject: first.member });
  if (!d.ok) return { ok: false, reason: d.held ? 'held' : d.lockdown ? 'lockdown' : d.paused ? 'paused' : 'try_later' };
  const now = await copyFor(expertId, bookingId); // he may have stopped while the opening was being logged
  if (!now) return { ok: false, reason: 'none' };
  const { name, area } = JSON.parse(open(WHAT, now.id, now.sealed)) as { name: string; area: string };
  return { ok: true, name, area, since: now.since };
}

/** s23: what he shared, with whom and since when. His own only. */
export async function detailsExport(memberId: string): Promise<{ with: string; since: string; name: string; area: string }[]> {
  const { rows } = await getPool('operational').query(
    `SELECT d.id, a.handle, d.shared_at, d.details_enc FROM operational.shared_details d JOIN operational.accounts a ON a.id = d.expert_account_id WHERE d.member_account_id = $1 ORDER BY d.shared_at`, [memberId]);
  return rows.map((r) => ({ with: r.handle as string, since: (r.shared_at as Date).toISOString(), ...(JSON.parse(open(WHAT, r.id, r.details_enc)) as { name: string; area: string }) }));
}
