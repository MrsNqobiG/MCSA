import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { availability } from '$lib/server/bookings';

/** L610 (A24): the next five days and which of the six times this verified expert can still take. Signed-in men only. */
export const GET: RequestHandler = async ({ params, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (!/^[A-Za-z0-9_]{3,24}$/.test(params.handle ?? '')) return json({ ok: false, reason: 'no_such_expert' }, { status: 404 });
  const r = await availability(params.handle ?? '', new Date(), locals.session.accountId);
  return r.ok ? json(r) : json(r, { status: 404 });
};
