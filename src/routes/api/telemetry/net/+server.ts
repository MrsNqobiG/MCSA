import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { getPool, storeConfigured } from '$lib/server/db';
import { limited, limitedHere } from '$lib/server/ratelimit';
import { AGE_BUCKETS } from '$lib/help-queue-age.js';

/**
 * Content-free net-health beacon (Block M). The service worker reports that the help card
 * failed to cache, that there was no card at all when he opened /help (help_fetch_failed), or that the card he was shown
 * could not be checked for a newer one (help_refresh_failed). It records an event NAME and a coarse device class. No
 * account, no session, no IP, no URL, nothing typed by anyone. De-identified at capture, so
 * it belongs in the analytics store (Data-Lifecycle type 10).
 * Best-effort: it is never awaited on the help path and its failure changes nothing.
 * O6: the page also says a help request kept on the phone is still unsent after a flush (`help_queue_stuck`), with a
 * coarse age bucket (src/lib/help-queue-age.js) and nothing else: no handle, no ticket ref, no time he tapped. Strict:
 * any other field is refused, and the bucket comes only with that event. Its time is stored rounded down to a quarter of an
 * hour: with few men on the app, an exact time beside an age could point to one man's request.
 */
const DEVICE = z.enum(['android', 'ios', 'desktop', 'other']);
const BUCKETS = AGE_BUCKETS.map((b) => b.label) as [string, ...string[]];
const Body = z.discriminatedUnion('event', [
  z.object({ event: z.enum(['sw_install_failed', 'help_fetch_failed', 'help_refresh_failed']), deviceClass: DEVICE }).strict(),
  z.object({ event: z.literal('help_queue_stuck'), deviceClass: DEVICE, ageBucket: z.enum(BUCKETS) }).strict()
]);

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (!storeConfigured('analytics')) return json({ ok: false }, { status: 503 });
  // a stuck request has its own count: men behind one address, or one phone's failed refreshes, can't use it up
  const many = [30, 10 * 60 * 1000] as const, from = getClientAddress(); // the address is used for the limiter only, never stored
  if (parsed.data.event === 'help_queue_stuck' ? limitedHere(`beacon:stuck:${from}`, ...many) : await limited(`beacon:${from}`, ...many)) return json({ ok: true, dropped: true });
  const { event, ...props } = parsed.data; // the strict schema allows only deviceClass (and ageBucket for help_queue_stuck)
  const row = [event, JSON.stringify(props)];
  // a random number below zero, not the next one: the numbers on either side have their exact times, and would give his back.
  // Not a promise: whoever can read this table, the analytics and monitor roles too, can see in which order lines came, and by watching it about when
  if (event === 'help_queue_stuck') await getPool('analytics').query(`INSERT INTO analytics.events (id, event, props, source, at, captured_at) OVERRIDING SYSTEM VALUE VALUES (-1 - floor(random() * 9e15)::bigint, $1, $2, 'page-beacon', date_bin('15 minutes', now(), 'epoch'), date_bin('15 minutes', now(), 'epoch'))`, row);
  else await getPool('analytics').query(`INSERT INTO analytics.events (event, props, source) VALUES ($1, $2, 'sw-beacon')`, row);
  return json({ ok: true });
};
