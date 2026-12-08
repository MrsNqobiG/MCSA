import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentConsents } from '$lib/server/identity';
import { getPool } from '$lib/server/db';
import { myRooms } from '$lib/server/posts';
import { deletionGraceDays } from '$lib/server/rights';
import gbv from '../../../../config/gbv.v0.json';

export const GET: RequestHandler = async ({ locals }) => {
  // L651 (gate 3): the lookup FAILED. An answer with no signedIn boolean is a failed check to the phone (MockupApp onMe):
  // it keeps his hint and any kept help request. `signedIn: false` here made it forget him and drop that request.
  if (!locals.session && locals.sessionError) return json({ ok: false, reason: 'unavailable' }, { status: 503, headers: { 'cache-control': 'no-store' } });
  if (!locals.session) return json({ signedIn: false });
  const id = locals.session.accountId;
  const acc = (await getPool('operational').query(
    `SELECT a.deletion_requested_at, a.created_at, p.avatar_recipe FROM operational.accounts a
       LEFT JOIN operational.profiles p ON p.account_id = a.id WHERE a.id = $1`, [id])).rows[0];
  // only WHETHER he checked in today — the value stays encrypted and is not read here
  const checkedInToday = ((await getPool('clinical').query(
    `SELECT 1 FROM clinical.checkins WHERE account_ref = $1 AND at >= date_trunc('day', now()) LIMIT 1`, [id])).rowCount ?? 0) > 0;
  // L601 (W2): his own counts for A14 — posts he wrote (not deleted, not demo) and Respect he gave. Counts only, no content.
  // review (L606): posts in a private Fireside or the sensitive room are not counted (the profile never names them), and a
  // failed count never takes down the session answer (the client would read him as signed out)
  let st: { posts?: number; respect?: number } | undefined;
  try {
    st = (await getPool('operational').query(
      `SELECT (SELECT count(*) FROM operational.posts WHERE account_id = $1 AND deleted_at IS NULL AND NOT is_demo
                 AND room_id <> $2 AND room_id NOT LIKE 'fs-%')::int AS posts,
              (SELECT count(*) FROM operational.reactions WHERE account_id = $1 AND kind = 'respect')::int AS respect`, [id, gbv.room.id])).rows[0];
  } catch { st = undefined; }
  return json({
    signedIn: true,
    stats: st ? { posts: st.posts ?? 0, respectGiven: st.respect ?? 0 } : null, // null: not known (the profile shows a dash)
    handle: locals.session.handle,
    role: locals.session.role,
    consents: await currentConsents(id),
    avatarRecipe: acc?.avatar_recipe ?? {},
    rooms: await myRooms(id),
    checkedInToday,
    joinedAt: acc?.created_at ?? null, // L620: A14's "here since"
    deletionRequestedAt: acc?.deletion_requested_at ?? null,
    // L402 gate 8 (operator 8 Dec, "Build the cancel"): the date his data is first due to go, worked out here (the
    // server's own grace setting), never on the phone. The sweep removes it on its first run from then.
    deletionDueAt: acc?.deletion_requested_at ? new Date(new Date(acc.deletion_requested_at).getTime() + deletionGraceDays() * 86_400_000).toISOString() : null
  });
};
