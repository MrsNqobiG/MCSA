import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { crewMan } from '$lib/server/crew-http';
import { myAwards } from '$lib/server/crew-huddles';

/** BM-26 (F47): his own awards, for him alone. No count, no place, never who suggested one. */
export const GET: RequestHandler = async ({ locals }) => {
  const me = crewMan(locals);
  return me instanceof Response ? me : json({ ok: true, ...(await myAwards(me.id)) }, { headers: { 'cache-control': 'no-store' } });
};
