/**
 * L407 — the private Fireside tier (post-demo workstream 4). Four Firesides from config/firesides.v0.json (working names;
 * the operator approves the final names). Privacy as strict as the sensitive tier:
 *  - never named to another man: profile, DM header ("Met in a Fireside", Δ082), lock screen, notification, tab title,
 *    search, shared link (nameForOthers is null; private rooms are also `sensitive`, so roomForLine and the home-feed
 *    filter already hide them);
 *  - no member counts, anywhere (discover() returns none);
 *  - joining asks for explicit special-information consent first, recorded and linked from the membership row; the
 *    database refuses a private membership without it (migration 0031); the consent words never name the Fireside;
 *  - leaving deletes the membership and its link; leaving the last private Fireside records a withdrawal;
 *  - the audit log says a private Fireside was joined or left, never which (audit events never carry health content).
 * No AI anywhere here; nothing infers a man's orientation, gender identity, disability or health.
 */
import cfg from '../../../config/firesides.v0.json';
import { getPool } from './db';
import { auditEvent } from './audit';
import { wordings } from './consent-wording';

export interface Fireside { id: string; key: string; name: string; desc: string; adultsOnly: boolean; opensAfterAccessibility: boolean; extraRules: string[]; welcome: string }
export const FIRESIDES: readonly Fireside[] = cfg.firesides;
export const HOUSE_RULES: readonly string[] = cfg.houseRules;
export const ACCESSIBILITY_READY: boolean = cfg.opening.accessibilityReady;

const byId = (id: string) => FIRESIDES.find((f) => f.id === id) ?? null;
export const isFireside = (id: string) => byId(id) !== null;

/** The rooms, written once per process (idempotent). Private ⇒ sensitive, so every sensitive-room rule applies. */
export async function ensureFiresideRooms(): Promise<void> {
  const op = getPool('operational');
  for (const f of FIRESIDES) {
    await op.query(
      `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories, sensitive, tier, adults_only)
       VALUES ($1, $2, $3, $4, NULL, true, 'private', $5)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, minors = EXCLUDED.minors,
         sensitive = true, tier = 'private', adults_only = EXCLUDED.adults_only`,
      [f.id, f.name, f.desc, !f.adultsOnly, f.adultsOnly]
    );
  }
}
let ready: Promise<void> | null = null;
const rooms = () => (ready ??= ensureFiresideRooms().catch((e) => { ready = null; throw e; }));
/** Once per process (L415 review: not four upserts per post). */
export const firesideRoomsOnce = () => rooms();

/** What another man may ever be told about a private Fireside: nothing (null). Other rooms are not decided here (undefined). */
export function nameForOthers(roomId: string): null | undefined {
  return isFireside(roomId) ? null : undefined;
}
export const dmMetLine = () => cfg.dmMetLine;

/** Firesides a man may see in discovery. Never a member count. */
export function discover(o: { adult: boolean; accessibilityReady: boolean; held: readonly string[] }) {
  return FIRESIDES.filter((f) => o.held.includes(f.id) && (!f.adultsOnly || o.adult) && (!f.opensAfterAccessibility || o.accessibilityReady))
    .map((f) => ({ id: f.id, name: f.name, desc: f.desc, rules: [...HOUSE_RULES, ...f.extraRules], welcome: f.welcome }));
}

/** F458: the man who holds this room is a moderator now, not only once. `r` is the room's row. */
export const HAS_MODERATOR = `EXISTS (SELECT 1 FROM operational.accounts h WHERE h.id = r.held_by AND h.role IN ('moderator', 'admin') AND h.deletion_requested_at IS NULL)`;

/** Rooms whose moderator holds them (Δ077): only these open. */
export async function heldFiresides(): Promise<string[]> {
  await rooms();
  const r = await getPool('operational').query(`SELECT r.id FROM operational.rooms r WHERE r.tier = 'private' AND ${HAS_MODERATOR}`);
  return r.rows.map((x: { id: string }) => x.id);
}

export type JoinResult = { ok: true } | { ok: false; reason: 'unknown' | 'consent' | 'age' };

/** Join, only with his yes. The consent row is written first and the membership points at it, in one transaction. */
export async function joinFireside(accountId: string, roomId: string, o: { consented: boolean; adult: boolean }): Promise<JoinResult> {
  const f = byId(roomId);
  if (!f) return { ok: false, reason: 'unknown' };
  if (!o.consented) return { ok: false, reason: 'consent' };
  if (f.adultsOnly && !o.adult) return { ok: false, reason: 'age' };
  await rooms();
  const word = wordings().get('fireside_private')!;
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('fireside:' || $1::text))`, [accountId]); // one join or leave at a time per man
    // already in it: nothing new is recorded (one membership, one consent)
    const already = await client.query(`SELECT 1 FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [roomId, accountId]);
    if (already.rowCount) { await client.query('COMMIT'); return { ok: true }; }
    await client.query(`INSERT INTO operational.consent_wordings (version, purpose, wording) VALUES ($1, $2, $3) ON CONFLICT (version) DO NOTHING`, [word.version, word.purpose, word.wording]);
    const c = await client.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'fireside_private', true, $2) RETURNING id`, [accountId, word.version]);
    await client.query(
      `INSERT INTO operational.room_members (room_id, account_id, consent_record_id) VALUES ($1, $2, $3)`,
      [roomId, accountId, c.rows[0].id]
    );
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(accountId, 'room.joined', {}); // the same event as every other room (L415, review of L407): never which, nor that it was private
  return { ok: true };
}

/** Leave: the membership and its link go; leaving the last private Fireside records the withdrawal (s11(2)(b)). */
export async function leaveFireside(accountId: string, roomId: string): Promise<boolean> {
  if (!isFireside(roomId)) return false;
  const client = await getPool('operational').connect();
  try {
    await client.query('BEGIN');
    // serialised with joinFireside per man (L407 review): two leaves at once can never both miss the withdrawal
    await client.query(`SELECT pg_advisory_xact_lock(hashtext('fireside:' || $1::text))`, [accountId]);
    const gone = await client.query(`DELETE FROM operational.room_members WHERE room_id = $1 AND account_id = $2`, [roomId, accountId]);
    if (!gone.rowCount) { await client.query('ROLLBACK'); return false; }
    await client.query(`DELETE FROM operational.room_prefs WHERE room_id = $1 AND account_id = $2`, [roomId, accountId]); // L618 (session C): his settings for it go too
    const left = await client.query(
      `SELECT 1 FROM operational.room_members m JOIN operational.rooms r ON r.id = m.room_id WHERE m.account_id = $1 AND r.tier = 'private' LIMIT 1`, [accountId]);
    if (!left.rowCount) {
      const word = wordings().get('fireside_private')!;
      await client.query(`INSERT INTO operational.consent_records (account_id, purpose, granted, wording_version) VALUES ($1, 'fireside_private', false, $2)`, [accountId, word.version]);
    }
    await client.query('COMMIT');
  } catch (e) {
    await client.query('ROLLBACK').catch(() => {});
    throw e;
  } finally {
    client.release();
  }
  await auditEvent(accountId, 'room.left', {}); // the same event as every other room
  return true;
}

/** His own private Firesides, for him alone (never for another man's view). */
export async function myFiresides(accountId: string): Promise<string[]> {
  const r = await getPool('operational').query(
    `SELECT m.room_id FROM operational.room_members m JOIN operational.rooms r ON r.id = m.room_id WHERE m.account_id = $1 AND r.tier = 'private' ORDER BY m.joined_at`, [accountId]);
  return r.rows.map((x: { room_id: string }) => x.room_id);
}
