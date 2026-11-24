import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { getPool, storeConfigured } from '$lib/server/db';
import { limited } from '$lib/server/ratelimit';
import { AGE_BUCKETS } from '$lib/help-queue-age.js';

/**
 * Content-free net-health beacon (Block M). The service worker reports that the help card
 * failed to cache, or that /help could not be fetched — the two ways the safety net can
 * silently fail on a man's phone. It records an event NAME and a coarse device class. No
 * account, no session, no IP, no URL, nothing typed by anyone. De-identified at capture, so
 * it belongs in the analytics store (Data-Lifecycle type 10).
 * Best-effort: it is never awaited on the help path and its failure changes nothing.
 * O6: the page also says a help request kept on the phone is still unsent after a flush (`help_queue_stuck`), with a
 * coarse age bucket (src/lib/help-queue-age.js) and nothing else: no handle, no ticket ref, no time he tapped. Strict:
 * any other field is refused, and the bucket comes only with that event.
 */
const DEVICE = z.enum(['android', 'ios', 'desktop', 'other']);
const BUCKETS = AGE_BUCKETS.map((b) => b.label) as [string, ...string[]];
const Body = z.discriminatedUnion('event', [
  z.object({ event: z.enum(['sw_install_failed', 'help_fetch_failed']), deviceClass: DEVICE }).strict(),
  z.object({ event: z.literal('help_queue_stuck'), deviceClass: DEVICE, ageBucket: z.enum(BUCKETS) }).strict()
]);

export const POST: RequestHandler = async ({ request, getClientAddress }) => {
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false }, { status: 400 });
  if (!storeConfigured('analytics')) return json({ ok: false }, { status: 503 });
  if (await limited(`beacon:${getClientAddress()}`, 30, 10 * 60 * 1000)) return json({ ok: true, dropped: true }); // the address is used for the limiter only, never stored
  await getPool('analytics').query(`INSERT INTO analytics.events (event, props, source) VALUES ($1, $2, 'sw-beacon')`, [
    parsed.data.event,
    JSON.stringify(parsed.data.event === 'help_queue_stuck' ? { deviceClass: parsed.data.deviceClass, ageBucket: parsed.data.ageBucket } : { deviceClass: parsed.data.deviceClass })
  ]);
  return json({ ok: true });
};
