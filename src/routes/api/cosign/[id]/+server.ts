import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { stopSharing } from '$lib/server/grootman';
import { takeBackAsk, tellDone } from '$lib/server/plan-backers';
import { limited } from '$lib/server/ratelimit';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** F12 — he deleted a Plan on his phone, so the copy he shared (with a brother or his grootman) goes too. Only his own. */
export const DELETE: RequestHandler = async ({ locals, params }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId, id = params.id ?? '';
  if (await limited(`cosign:${me}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (!UUID.test(id) || !((await takeBackAsk(me, id)) || (await stopSharing(me, id)))) return json({ ok: false, reason: 'not_found' }, { status: 404 });
  return json({ ok: true });
};

const Done = z.object({ done: z.boolean() });
/** BM-10 (L1129): he tells the brother who co-signed that he finished, or takes that back. */
export const POST: RequestHandler = async ({ locals, params, request }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  const me = locals.session.accountId, b = Done.safeParse(await request.json().catch(() => null));
  if (await limited(`cosign:${me}`, 30, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  if (!b.success) return json({ ok: false, reason: 'invalid' }, { status: 400 });
  return (await tellDone(me, params.id ?? '', b.data.done)) ? json({ ok: true }) : json({ ok: false, reason: 'not_found' }, { status: 404 });
};
