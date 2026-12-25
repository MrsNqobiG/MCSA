import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { profileRooms } from '$lib/server/room-prefs';
import { profileShoutouts } from '$lib/server/shoutouts';

/** L607 (W6 + A15): what another man sees of him — the open rooms he is in and shows, and (F2) the shoutouts he chose to show there. Signed-in men only. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const r = await profileRooms(locals.session.accountId, params.handle ?? '');
  return r.ok ? json({ ...r, shoutouts: await profileShoutouts(locals.session.accountId, params.handle ?? '') }) : json(r, { status: 404 });
};
