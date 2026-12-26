import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { myCard, newMajita, sayWelcome, shareCard, takeBackCard } from '$lib/server/welcome';
import { crewMan } from '$lib/server/crew-http';
import { limited } from '$lib/server/ratelimit';
import { leavingNo } from '$lib/server/leaving';

const Body = z.union([z.strictObject({ share: z.boolean(), rooms: z.boolean() }), z.strictObject({ welcome: z.string().trim().min(3).max(24) })]);

const After = z.string().regex(/^[A-Za-z0-9_]{3,24}$/).nullable();

/** N100 — his own card, and the cards new men chose to share: a page of them, or none with ?only=card. */
export const GET: RequestHandler = async ({ locals, url }) => {
  if (!locals.session) return json({ ok: false, reason: 'signed_out' }, { status: 401 });
  if (locals.session.role !== 'member') return json({ ok: true, membersOnly: true });
  const after = After.safeParse(url.searchParams.get('after'));
  if (!after.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const me = locals.session.accountId;
  const [card, strip] = await Promise.all([myCard(me), url.searchParams.get('only') === 'card' ? { men: [], more: false } : newMajita(me, after.data)]);
  return json({ ok: true, card, strip: strip.men, more: strip.more }, { headers: { 'cache-control': 'no-store' } });
};

/** { share, rooms }: only his own tap shows his card, or takes it back. { welcome: handle }: "Aweh, welcome", once. */
export const POST: RequestHandler = async ({ locals, request }) => {
  const m = crewMan(locals);
  if (m instanceof Response) return m;
  if (await limited(`welcome:${m.id}`, 60, 10 * 60 * 1000)) return json({ ok: false, reason: 'rate_limited', helpUrl: '/help' }, { status: 429 });
  const b = Body.safeParse(await request.json().catch(() => null));
  if (!b.success) return json({ ok: false, reason: 'bad_request' }, { status: 400 });
  const leaving = ('welcome' in b.data || b.data.share) && (await leavingNo(m.id)); // L834
  if (leaving) return leaving;
  const r = 'welcome' in b.data ? await sayWelcome(m.id, b.data.welcome) : b.data.share ? await shareCard(m.id, b.data.rooms) : await takeBackCard(m.id);
  return json(r, { status: r.ok ? 200 : r.reason === 'not_found' ? 404 : 409 });
};
