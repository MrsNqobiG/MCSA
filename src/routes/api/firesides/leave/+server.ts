import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { leaveFireside } from '$lib/server/firesides';

// L407: leaving deletes the membership and its consent link; the last one left records the withdrawal.
const Body = z.object({ roomId: z.string().min(1).max(32) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  return json({ ok: await leaveFireside(locals.session.accountId, parsed.data.roomId) });
};
