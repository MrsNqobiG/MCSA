import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { currentConsents } from '$lib/server/identity';
import { getPool } from '$lib/server/db';

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ signedIn: false });
  const { rows } = await getPool('operational').query('SELECT avatar_recipe FROM operational.profiles WHERE account_id = $1', [locals.session.accountId]);
  return json({
    signedIn: true,
    handle: locals.session.handle,
    role: locals.session.role,
    consents: await currentConsents(locals.session.accountId),
    avatarRecipe: rows[0]?.avatar_recipe ?? {}
  });
};
