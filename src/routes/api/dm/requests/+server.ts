import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { ask, standing } from '$lib/server/talk';
import { HANDLE_RE } from '$lib/server/handle';
import { limited } from '$lib/server/ratelimit';

/** MS-01 — where he stands with one man (GET ?handle=), and "Can we talk?" (POST { handle, note? }). */
const Handle = z.string().regex(HANDLE_RE);
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`talk-look:${locals.session.accountId}`, 120, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const h = Handle.safeParse(url.searchParams.get('handle'));
  if (!h.success) return json({ ok: false, reason: 'not_found' }, { status: 404 });
  return json({ ok: true, ...(await standing(locals.session.accountId, h.data)) }, { headers: { 'cache-control': 'no-store' } });
};
export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`talk-ask:${locals.session.accountId}`, 30, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const b = z.object({ handle: Handle, note: z.string().max(400).default('') }).strict().safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await ask(locals.session.accountId, b.data.handle, b.data.note);
  return json(r, { status: r.ok ? 200 : r.reason === 'not_found' ? 404 : r.reason === 'rate_limited' ? 429 : r.reason === 'too_long' ? 400 : 403 });
};
