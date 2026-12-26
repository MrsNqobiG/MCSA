import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { deleteMessage, editMessage } from '$lib/server/dm';
import { limited } from '$lib/server/ratelimit';

/** MS-07, MS-08 — his own message: new words for a short time (PATCH { body }), or gone for both of them (DELETE). */
const HOUR = 60 * 60 * 1000;

export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-edit:${locals.session.accountId}`, 60, HOUR)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ body: z.string().min(1).max(2000), was: z.string().max(2000).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await editMessage(locals.session.accountId, params.id, params.message, parsed.data.body, parsed.data.was);
  return json(r, { status: r.ok ? 200 : r.reason === 'not_found' ? 404 : r.reason === 'changed_elsewhere' ? 409 : 400 });
};

export const DELETE: RequestHandler = async ({ locals, params, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-delete:${locals.session.accountId}`, 1000, HOUR)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const as = url.searchParams.get('as'); // F20: a delete that waited on the phone goes only as the man who asked for it
  if (as !== null && as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const r = await deleteMessage(locals.session.accountId, params.id, params.message);
  return json(r, { status: r.ok ? 200 : 404 });
};
