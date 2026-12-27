import { getPool } from './db';
import { detailsOf } from './profile-details';
import { towards } from './striving';
import notifCfg from '../../../config/notifications.v0.json';
import { roomConfig, knownRoom } from './posts';

/**
 * L607 (W6, A18 Room settings): his switches per room. Operational store; no health content (the colour switch says only
 * WHETHER he would show his colour in a room, never a mood). No row = the defaults. The design's fourth switch ("Let
 * members message me") is not here: DMs follow their own safety design (MDR), and the switch says so on the phone.
 */
export type Prefs = { notify: boolean; moodRing: boolean; showOnProfile: boolean };
export type PrefKey = keyof Prefs;
// operator, 10 Nov 2026: the mood ring is "Hidden by default", per room
export const DEFAULT_PREFS: Readonly<Prefs> = Object.freeze({ notify: true, moodRing: false, showOnProfile: true });
const COLUMN: Record<PrefKey, string> = { notify: 'notify', moodRing: 'mood_ring', showOnProfile: 'show_on_profile' };

/**
 * Never named on a profile, whatever his switch says: a private Fireside, a sensitive room, and the rooms whose names state
 * special personal information (config/notifications.v0.json roomsNeverNamed: Mental Health, Faith). Safety review of L616.
 */
export const neverOnProfile = (roomId: string) => roomId.startsWith('k-') || roomConfig(roomId)?.sensitive === true || (notifCfg.roomsNeverNamed as string[]).includes(roomId);

/** security review (11 Nov): a room members asked for may be named for something health-adjacent ("After the Loss"), so it is
 *  off his profile until he turns it on; the design's own rooms keep the design's default */
const defaultsFor = (roomId: string): Prefs => (roomId.startsWith('c-') ? { ...DEFAULT_PREFS, showOnProfile: false } : { ...DEFAULT_PREFS });
const fromRow = (r: Record<string, unknown> | undefined, roomId: string): Prefs =>
  r ? { notify: r.notify === true, moodRing: r.mood_ring === true, showOnProfile: r.show_on_profile === true } : defaultsFor(roomId);

export async function getPrefs(accountId: string, roomId: string): Promise<Prefs> {
  const { rows } = await getPool('operational').query(
    `SELECT notify, mood_ring, show_on_profile FROM operational.room_prefs WHERE account_id = $1 AND room_id = $2`, [accountId, roomId]);
  return fromRow(rows[0], roomId);
}

export async function setPref(accountId: string, roomId: string, key: PrefKey, on: boolean):
  Promise<{ ok: true; prefs: Prefs } | { ok: false; reason: 'bad_room' | 'bad_switch' }> {
  if (!Object.hasOwn(COLUMN, key)) return { ok: false, reason: 'bad_switch' };
  const cfg = await knownRoom(roomId);
  if (!cfg || cfg.wall) return { ok: false, reason: 'bad_room' };
  // safety review of L616: a sensitive room or a private Fireside has settings only for its members (never a row that says
  // he looked at one), and a room that has no row yet is refused cleanly, never a database error
  const op0 = getPool('operational');
  const ok = await op0.query(
    `SELECT 1 FROM operational.rooms r LEFT JOIN operational.room_members m ON m.room_id = r.id AND m.account_id = $2
      WHERE r.id = $1 AND (NOT r.sensitive OR m.account_id IS NOT NULL)`, [roomId, accountId]);
  if (!ok.rowCount) return { ok: false, reason: 'bad_room' };
  const col = COLUMN[key]; // from the fixed map above, never from input
  const d = defaultsFor(roomId);
  const { rows } = await getPool('operational').query(
    `INSERT INTO operational.room_prefs (account_id, room_id, notify, mood_ring, show_on_profile)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (account_id, room_id) DO UPDATE SET ${col} = $6, updated_at = now(), captured_at = now()
     RETURNING notify, mood_ring, show_on_profile`,
    [accountId, roomId, key === 'notify' ? on : d.notify, key === 'moodRing' ? on : d.moodRing, key === 'showOnProfile' ? on : d.showOnProfile, on]);
  return { ok: true, prefs: fromRow(rows[0], roomId) };
}

export type RoomSwitches = { id: string; name: string; notify: boolean; showOnProfile: boolean; neverOnProfile: boolean };
/** N32 and N14: his rooms and their switches, in the order he joined. Never a private Fireside (as myRooms, L415). */
export async function myRoomSwitches(accountId: string): Promise<RoomSwitches[]> {
  const { rows } = await getPool('operational').query(
    `SELECT m.room_id, p.notify, p.mood_ring, p.show_on_profile FROM operational.room_members m
       JOIN operational.rooms r ON r.id = m.room_id
       LEFT JOIN operational.room_prefs p ON p.account_id = m.account_id AND p.room_id = m.room_id
      WHERE m.account_id = $1 AND r.tier NOT IN ('private', 'crew') ORDER BY m.joined_at`, [accountId]);
  const out: RoomSwitches[] = [];
  for (const r of rows) {
    const cfg = await knownRoom(r.room_id);
    if (!cfg) continue;
    const prefs = fromRow(r.notify === null ? undefined : r, r.room_id);
    const never = neverOnProfile(r.room_id);
    out.push({ id: r.room_id, name: cfg.name, notify: prefs.notify, showOnProfile: prefs.showOnProfile && !never, neverOnProfile: never });
  }
  return out;
}

/** "Notify me": may a room-related line (a reaction on his post, a reply to it) reach him? Fails open to the default. */
export async function notifyAllowed(accountId: string, roomId: string): Promise<boolean> {
  try { return (await getPrefs(accountId, roomId)).notify; } catch { return DEFAULT_PREFS.notify; }
}

/** The rooms each man lets show on his profile, for several men in one query: the one rule, for A15 and the welcome cards (F11). */
export async function shownRooms(accountIds: string[]): Promise<Map<string, string[]>> {
  const men = new Map<string, string[]>();
  if (!accountIds.length) return men;
  const { rows } = await getPool('operational').query(
    `SELECT m.account_id, m.room_id FROM operational.room_members m
       JOIN operational.rooms r ON r.id = m.room_id
       LEFT JOIN operational.room_prefs p ON p.account_id = m.account_id AND p.room_id = m.room_id
      WHERE m.account_id = ANY($1::uuid[]) AND r.tier = 'open' AND NOT r.sensitive AND COALESCE(p.show_on_profile, NOT r.community) AND NOT (m.room_id = ANY($2::text[]))
      ORDER BY m.joined_at`, [accountIds, notifCfg.roomsNeverNamed]);
  for (const r of rows) if (!neverOnProfile(r.room_id)) men.set(r.account_id, [...(men.get(r.account_id) ?? []), r.room_id]);
  return men;
}

/**
 * What another man sees of him on A15: the open rooms he is in and shows. Never a sensitive room or a private Fireside.
 * A man who blocked the viewer, or who asked for deletion, is not found (the design: "men who blocked you never appear").
 */
export async function profileRooms(viewerId: string, handle: string): Promise<{ ok: true; rooms: string[]; blockedByMe: boolean; province: string | null; languages: string[]; scene: string | null; towards: string } | { ok: false; reason: 'not_found' }> {
  if (!/^[A-Za-z0-9_]{3,24}$/.test(handle)) return { ok: false, reason: 'not_found' };
  const op = getPool('operational');
  const acc = (await op.query(
    `SELECT a.id FROM operational.accounts a
      WHERE lower(a.handle) = lower($1) AND a.deletion_requested_at IS NULL
        AND NOT EXISTS (SELECT 1 FROM operational.dm_blocks b WHERE b.blocker_id = a.id AND b.blocked_id = $2)`, [handle, viewerId])).rows[0];
  if (!acc) return { ok: false, reason: 'not_found' };
  const rooms = (await shownRooms([acc.id])).get(acc.id) ?? [];
  // U11 (A15): whether HE blocked this man, so his Block button shows the truth. Never whether the other man blocked him.
  const blockedByMe = (await op.query(`SELECT 1 FROM operational.dm_blocks WHERE blocker_id = $1 AND blocked_id = $2`, [viewerId, acc.id])).rowCount === 1;
  return { ok: true, rooms, blockedByMe, ...(await detailsOf(acc.id)), towards: await towards(viewerId, acc.id) }; // N98; F23: what he chose to show, and nothing until he does
}
