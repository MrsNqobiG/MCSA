import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { threadInfo } from '$lib/server/dm';

/** MS-05 — who one of his threads is with (participant only). Reads no message and marks nothing read. */
export const GET: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const info = await threadInfo(locals.session.accountId, params.id);
  return info ? json({ ok: true, ...info }) : json({ ok: false, reason: 'not_found' }, { status: 404 });
};
