import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { fileReport } from '$lib/server/reports';
import { limited } from '$lib/server/ratelimit';

// A man reports something (M6). He learns only that it was received — never a queue, a tier,
// a category or who will read it (the same rule as posting).
const Body = z.object({
  kind: z.enum(['post', 'member', 'dm', 'shoutout']),
  ref: z.string().min(1).max(64),
  roomId: z.string().max(32).nullable().optional(),
  reason: z.string().max(300).nullable().optional(),
  as: z.string().max(24).optional()
});

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`report:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const { as, ...report } = parsed.data;
  if (as !== undefined && as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const res = await fileReport(locals.session.accountId, report);
  return json(res, { status: res.ok ? 200 : res.reason === 'not_found' ? 404 : 400 });
};
