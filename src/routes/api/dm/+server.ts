import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { inbox, unlockState, openThread, setBlock } from '$lib/server/dm';
import { requests } from '$lib/server/talk';
import { pagesOf } from '$lib/server/http';
import { limited } from '$lib/server/ratelimit';

/** A19/A21 — his inbox and the earned unlock (GET); open a thread (POST { handle }); block/unblock (POST { block: handle, on }). */
const Body = z.union([z.object({ handle: z.string().min(3).max(24) }), z.object({ block: z.string().min(3).max(24), on: z.boolean(), as: z.string().max(24).optional() })]);

export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const [unlock, box, asks] = await Promise.all([unlockState(locals.session.accountId), inbox(locals.session.accountId, pagesOf(url)), requests(locals.session.accountId)]);
  return json({ ok: true, me: locals.session.handle, unlocked: unlock.unlocked, marks: unlock.marks, ...box, requests: asks, canAsk: locals.session.role === 'member' });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`dm-open:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if ('block' in parsed.data) {
    if (parsed.data.as !== undefined && parsed.data.as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 }); // F30: kept on the phone by another man
    const res = await setBlock(locals.session.accountId, parsed.data.block, parsed.data.on);
    return json(res, { status: res.ok ? 200 : 400 });
  }
  const res = await openThread(locals.session.accountId, parsed.data.handle);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : 403 });
};
