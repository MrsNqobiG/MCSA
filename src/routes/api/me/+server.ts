import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentConsents } from '$lib/server/identity';
import { getPool } from '$lib/server/db';
import { myRooms } from '$lib/server/posts';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ signedIn: false });
  const id = locals.session.accountId;
  const acc = (await getPool('operational').query(
    `SELECT a.deletion_requested_at, p.avatar_recipe FROM operational.accounts a
       LEFT JOIN operational.profiles p ON p.account_id = a.id WHERE a.id = $1`, [id])).rows[0];
  // only WHETHER he checked in today — the value stays encrypted and is not read here
  const checkedInToday = ((await getPool('clinical').query(
    `SELECT 1 FROM clinical.checkins WHERE account_ref = $1 AND at >= date_trunc('day', now()) LIMIT 1`, [id])).rowCount ?? 0) > 0;
  // L601 (W2): his own counts for A14 — posts he wrote (not deleted, not demo) and Respect he gave. Counts only, no content.
  const st = (await getPool('operational').query(
    `SELECT (SELECT count(*) FROM operational.posts WHERE account_id = $1 AND deleted_at IS NULL AND NOT is_demo)::int AS posts,
            (SELECT count(*) FROM operational.reactions WHERE account_id = $1 AND kind = 'respect')::int AS respect`, [id])).rows[0];
  return json({
    signedIn: true,
    stats: { posts: st?.posts ?? 0, respectGiven: st?.respect ?? 0 },
    handle: locals.session.handle,
    role: locals.session.role,
    consents: await currentConsents(id),
    avatarRecipe: acc?.avatar_recipe ?? {},
    rooms: await myRooms(id),
    checkedInToday,
    deletionRequestedAt: acc?.deletion_requested_at ?? null
  });
};
