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
  return json({
    signedIn: true,
    handle: locals.session.handle,
    role: locals.session.role,
    consents: await currentConsents(id),
    avatarRecipe: acc?.avatar_recipe ?? {},
    rooms: await myRooms(id),
    checkedInToday,
    deletionRequestedAt: acc?.deletion_requested_at ?? null
  });
};
