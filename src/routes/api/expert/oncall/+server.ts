import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requireStaff } from '$lib/server/authz';
import { setOnCall, onCallState } from '$lib/server/bookings';

/** E4 — the on-call switch. A verified expert switches only themselves; every change is audited. */
export const GET: RequestHandler = async ({ locals }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  return json({ ok: true, onCall: await onCallState(me.accountId) });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  const me = requireStaff(locals, ['expert'], 'verified expert role');
  const parsed = z.object({ active: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const res = await setOnCall(me.accountId, parsed.data.active);
  return json(res, { status: res.ok ? 200 : 400 });
};
