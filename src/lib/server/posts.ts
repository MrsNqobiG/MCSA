import lexicon from '../../../config/lexicon.v1.json';
import gbv from '../../../config/gbv.v0.json';
import { presortWith } from '../lexicon.js';
import { getPool } from './db';
import { hasConsent } from './identity';
import { auditEvent } from './audit';
// @ts-expect-error generated JS module without types
import { ROOMS } from '../mockup/logic.js';

/**
 * Posts + the human-review queue (NODE A6; GBV addendum G1–G2).
 *
 * The order below IS the rule "block the harmful, never block the hurting":
 *   1. the post is published — unconditionally, before anything is inferred;
 *   2. only then is it pre-sorted, and only if he consented to crisis features
 *      (pre-sorting infers something health-adjacent: a data use, so consent gates it —
 *      help itself is never gated);
 *   3. a hit creates ONE distress-queue item for a human. Nothing else happens: no block,
 *      no hide, no notification to anyone outside the platform, no automated action.
 * `gbv_own_behaviour` additionally sets legal_open — duty-to-warn is an OPEN legal item
 * (MDR), so reviewers are told to offer help only and escalate to the operator.
 */
export const presort = (text: string) => presortWith(lexicon as never, text);

interface RoomCfg { id: string; name: string; desc: string; minors: boolean; stickers: string[] | null }

export function roomConfig(roomId: string): RoomCfg | null {
  if (roomId === gbv.room.id) {
    return { id: gbv.room.id, name: gbv.room.name, desc: gbv.room.desc, minors: gbv.room.minors, stickers: gbv.room.allowedStickerCategories };
  }
  const r = (ROOMS as { id: string; name: string; desc: string }[]).find((x) => x.id === roomId);
  return r ? { id: r.id, name: r.name, desc: r.desc, minors: true, stickers: null } : null;
}

/** Rooms come from the mock-up's own ROOMS list plus the operator-approved GBV room. Idempotent. */
export async function ensureRooms(): Promise<void> {
  const op = getPool('operational');
  const all = [...(ROOMS as { id: string }[]).map((r) => r.id), gbv.room.id];
  for (const rid of [...new Set(all)]) {
    const c = roomConfig(rid)!;
    await op.query(
      `INSERT INTO operational.rooms (id, name, description, minors, sticker_categories) VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description,
         minors = EXCLUDED.minors, sticker_categories = EXCLUDED.sticker_categories`,
      [c.id, c.name, c.desc, c.minors, c.stickers]
    );
  }
}

let roomsReady: Promise<void> | null = null;
/** rooms are inserted once per process before the first write that needs them */
const rooms = () => (roomsReady ??= ensureRooms().catch((e) => { roomsReady = null; throw e; }));

export async function joinRoom(accountId: string, roomId: string): Promise<boolean> {
  if (!roomConfig(roomId)) return false;
  await rooms();
  await getPool('operational').query(
    `INSERT INTO operational.room_members (room_id, account_id) VALUES ($1, $2) ON CONFLICT DO NOTHING`,
    [roomId, accountId]
  );
  // deliberately NO analytics event and NO room id in the audit trail: support-room
  // membership can imply health status (CLAUDE.md §2)
  await auditEvent(accountId, 'room.joined', {});
  return true;
}

export type CreatePostResult = { ok: true; postId: string; offeredHelp: boolean } | { ok: false; reason: 'bad_room' | 'empty' };

export async function createPost(input: { accountId: string; roomId: string; body: string; parentId?: string; isDemo?: boolean }): Promise<CreatePostResult> {
  const body = input.body.trim();
  if (!body) return { ok: false, reason: 'empty' };
  if (!roomConfig(input.roomId)) return { ok: false, reason: 'bad_room' };
  await rooms();

  // 1. publish — always, first.
  const { rows } = await getPool('operational').query(
    `INSERT INTO operational.posts (account_id, room_id, parent_id, body, is_demo) VALUES ($1, $2, $3, $4, $5) RETURNING id`,
    [input.accountId, input.roomId, input.parentId ?? null, body.slice(0, 5000), input.isDemo === true]
  );
  const postId: string = rows[0].id;
  await auditEvent(input.accountId, 'post.created', { postId }); // no body, no room

  // 2. pre-sort only with consent; 3. a hit → one human-review item, nothing else.
  let offeredHelp = false;
  if (await hasConsent(input.accountId, 'crisis_features')) {
    const all = presort(body);
    // ONLY the GBV categories queue today. The mock-up's card for the generic 'distress'
    // phrases tells him "This stays on your phone. Nobody was notified." — queueing those
    // would make that sentence false. Mock-up copy vs NODE A6 is an open operator decision
    // (ledger L16); until it is settled the generic phrases stay on-device, as designed.
    const cats = all.categories.filter((c) => c.startsWith('gbv_'));
    const hit = { categories: cats, legalOpen: all.legalOpen && cats.includes('gbv_own_behaviour') };
    if (hit.categories.length) {
      offeredHelp = true;
      const item = await getPool('clinical').query(
        `INSERT INTO clinical.review_items (post_ref, account_ref, queue, categories, legal_open, lexicon_version)
         VALUES ($1, $2, 'distress', $3, $4, $5) RETURNING id`,
        [postId, input.accountId, hit.categories, hit.legalOpen, (lexicon as { version: string }).version]
      );
      await auditEvent(input.accountId, 'review.queued', { itemId: item.rows[0].id }); // no category, no content
    }
  }
  return { ok: true, postId, offeredHelp };
}
