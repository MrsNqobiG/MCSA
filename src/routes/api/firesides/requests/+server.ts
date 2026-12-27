import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestFireside, myRequests } from '$lib/server/fireside-community';
import { leavingNo } from '$lib/server/leaving';
import { limited } from '$lib/server/ratelimit';

/** L613 (N7): "Start a Fireside" is a request; staff decide. He sees his own requests and their status (and a reason if declined). */
const Body = z.object({ name: z.string().min(1).max(60), purpose: z.string().min(1).max(300), language: z.string().min(1).max(20) });

export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  return json({ ok: true, requests: await myRequests(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (locals.session.role !== 'member') return json({ ok: false, reason: 'members_only' }, { status: 403 });
  if (await limited(`fireside-request:${locals.session.accountId}`, 5, 24 * 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const no = await leavingNo(locals.session.accountId); // L837
  if (no) return no;
  const r = await requestFireside(locals.session.accountId, parsed.data);
  return r.ok ? json(r) : json(r, { status: 400 });
};
