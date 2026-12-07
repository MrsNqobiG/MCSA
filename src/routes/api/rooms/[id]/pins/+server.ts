import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { pin } from '$lib/server/fireside-community';

/** L613 (MJ-04): pin a post of this room or a titled resource. The module decides who may (room moderator, admin, verified expert). */
const Body = z.union([z.object({ postId: z.string().uuid() }), z.object({ title: z.string().min(1).max(120), url: z.string().max(500).optional() })]);

export const POST: RequestHandler = async ({ params, request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  // L624 (security review, 11 Nov; CLAUDE.md §4): every write route is rate-limited
  if (await limited(`pin:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_pin' }, { status: 400 });
  const r = await pin({ accountId: locals.session.accountId, role: locals.session.role }, params.id ?? '', parsed.data);
  return r.ok ? json(r) : json(r, { status: r.reason === 'forbidden' ? 403 : r.reason === 'not_found' ? 404 : 400 });
};
