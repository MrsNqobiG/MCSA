import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { joinFireside, heldFiresides, discover, ACCESSIBILITY_READY } from '$lib/server/firesides';
import { leavingNo } from '$lib/server/leaving';
import { env } from '$lib/server/env';

// L407: joining a private Fireside needs his explicit yes in the same request (special personal information).
const Body = z.object({ roomId: z.string().min(1).max(32), consented: z.literal(true) });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'consent' }, { status: 400 });
  const no = await leavingNo(locals.session.accountId); // L837
  if (no) return no;
  const adult = env().AGE_POLICY === '18_PLUS';
  // only a Fireside he can see in discovery can be joined: held by a moderator, open to his age, past its access gate
  const open = discover({ adult, accessibilityReady: ACCESSIBILITY_READY, held: await heldFiresides() }).some((f) => f.id === parsed.data.roomId);
  if (!open) return json({ ok: false, reason: 'not_open' }, { status: 404 });
  if (await limited(`room-join:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const r = await joinFireside(locals.session.accountId, parsed.data.roomId, { consented: true, adult });
  return json(r, { status: r.ok ? 200 : 403 });
};
