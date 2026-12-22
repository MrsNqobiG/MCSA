import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { removeShoutout, showShoutout } from '$lib/server/shoutouts';
import { limited } from '$lib/server/ratelimit';

const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });
const tooMany = () => json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
const bad = () => json({ ok: false, reason: 'bad_request' }, { status: 400 });
const Show = z.strictObject({ shownOn: z.enum(['private', 'profile', 'wall']) });

/** Where it shows: his choice alone, the man who received it. */
export const PATCH: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return signedOut();
  if (await limited(`shoutout-change:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return tooMany();
  const s = Show.safeParse(await request.json().catch(() => null));
  if (!s.success) return bad();
  const r = await showShoutout(locals.session.accountId, params.id, s.data.shownOn);
  return json(r, { status: r.ok ? 200 : 404 });
};

export const DELETE: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return signedOut();
  if (await limited(`shoutout-change:${locals.session.accountId}`, 60, 10 * 60 * 1000)) return tooMany();
  const r = await removeShoutout(locals.session.accountId, params.id);
  return json(r, { status: r.ok ? 200 : 404 });
};
