import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { joinRoom, knownRoom, myRooms } from '$lib/server/posts';
import { leavingNo } from '$lib/server/leaving';
import { env } from '$lib/server/env';

const Body = z.object({ roomId: z.string().min(1).max(32) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  const no = await leavingNo(locals.session.accountId); // L837
  if (no) return no;
  const cfg = await knownRoom(parsed.data.roomId);
  if (!cfg) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  // Operator Q5: some rooms stay closed to 16–17 accounts even if AGE_POLICY ever widens.
  // Under 18_PLUS every account is an adult; under INCLUDE_16_17 a minors-closed room is
  // refused outright until per-account age exists to check against.
  if (!cfg.minors && env().AGE_POLICY !== '18_PLUS') return json({ ok: false, reason: 'adults_only' }, { status: 403 });
  if (await limited(`room-join:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  // L415: a private Fireside is joined only through /api/firesides/join (consent first): here it is refused, never "ok"
  if (!(await joinRoom(locals.session.accountId, parsed.data.roomId))) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  return json({ ok: true, rooms: await myRooms(locals.session.accountId) });
};
