import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { crewMan, crewNo as no } from '$lib/server/crew-http';
import { crewForJoining } from '$lib/server/crews';

/** MJ-19 — what he reads before joining. A crew he can't join answers like one that doesn't exist. */
export const GET: RequestHandler = async ({ locals, params }) => {
  const me = crewMan(locals);
  if (me instanceof Response) return me;
  const crew = await crewForJoining(me.id, params.id);
  return crew ? json({ ok: true, crew }, { headers: { 'cache-control': 'no-store' } }) : no('not_open');
};
