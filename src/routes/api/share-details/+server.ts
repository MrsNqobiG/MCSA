import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { limited } from '$lib/server/ratelimit';
import { MAX_LETTERS, mySharedDetails, shareDetails, stopSharingDetails } from '$lib/server/share-details';

/** F155 (N28, ST-18): share his name and area on one booking (POST), who has a copy (GET, never the words), stop (DELETE). */
const Send = z.object({ bookingId: z.uuid(), name: z.string().max(MAX_LETTERS * 4), area: z.string().max(MAX_LETTERS * 4), consented: z.boolean() }).strict();
const Stop = z.object({ id: z.uuid() }).strict();
const signedOut = () => json({ ok: false, reason: 'signed_out' }, { status: 401 });

export const GET: RequestHandler = async ({ locals, setHeaders }) => {
  if (!locals.session) return signedOut();
  setHeaders({ 'cache-control': 'no-store' });
  return json({ ok: true, shared: await mySharedDetails(locals.session.accountId) });
};

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return signedOut();
  if (await limited(`share-details:${locals.session.accountId}`, 20, 60 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited' }, { status: 429 });
  const b = Send.safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const r = await shareDetails(locals.session.accountId, b.data);
  return json(r, { status: r.ok ? 200 : r.reason === 'no_booking' ? 409 : 400 });
};

/** Stopping has no limit: nothing may stand between him and taking it back. */
export const DELETE: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return signedOut();
  const b = Stop.safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  await stopSharingDetails(locals.session.accountId, b.data.id); // already gone is what he asked for
  return json({ ok: true });
};
