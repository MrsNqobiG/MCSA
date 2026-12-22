import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { HANDLE_RE } from '$lib/server/handle';
import { countsDefault, mutedMen, setCountsDefault, setMute } from '$lib/server/mutes';
import { limited } from '$lib/server/ratelimit';

/** MS-12, ST-06 — the men he muted and his counts switch (GET); mute or unmute one man (POST { handle, on }); the switch (PATCH { counts }). */
export const GET: RequestHandler = async ({ locals }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const id = locals.session.accountId;
  const [muted, counts] = await Promise.all([mutedMen(id), countsDefault(id)]);
  return json({ ok: true, me: locals.session.handle, muted, counts });
};

export const POST: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`mute:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ handle: z.string().regex(HANDLE_RE), on: z.boolean(), as: z.string().max(24).optional() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  if (parsed.data.as !== undefined && parsed.data.as !== locals.session.handle) return json({ ok: false, reason: 'other_man' }, { status: 409 });
  const r = await setMute(locals.session.accountId, parsed.data.handle, parsed.data.on);
  return json(r, { status: r.ok ? 200 : 404 });
};

export const PATCH: RequestHandler = async ({ locals, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (await limited(`mute:${locals.session.accountId}`, 60, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const parsed = z.object({ counts: z.boolean() }).safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  await setCountsDefault(locals.session.accountId, parsed.data.counts);
  return json({ ok: true, counts: parsed.data.counts });
};
