import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { leaveRoom, myRooms } from '$lib/server/posts';

const Body = z.object({ roomId: z.string().min(1).max(32) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (!(await leaveRoom(locals.session.accountId, parsed.data.roomId))) return json({ ok: false, reason: 'bad_room' }, { status: 404 });
  return json({ ok: true, rooms: await myRooms(locals.session.accountId) });
};
