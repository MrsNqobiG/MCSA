import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { tryWin } from '$lib/server/walls';
import { leavingNo } from '$lib/server/leaving';
import { limited } from '$lib/server/ratelimit';

/** "Try this too" — counts him once (its author sees a number, never who) and gives his Plan its first words. No body is read. */
export const POST: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`win-try:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const no = await leavingNo(locals.session.accountId); // L837
  if (no) return no;
  const r = await tryWin(locals.session.accountId, params.id);
  return json(r, { status: r.ok ? 200 : 404 });
};
