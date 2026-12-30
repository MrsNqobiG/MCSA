import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { forgetPhone } from '$lib/server/my-reminders';

/**
 * F392: somebody logged out on this phone (service-worker.ts asks). No session: it may have run out. The push address is the proof, and
 * No limit either: many men share one address on a phone network, and a refused log-out would go on telling the next man. `alone` says whether the browser may let go of that address too (false: an on-call person's alerts still use it).
 */
const Body = z.object({ e: z.string().min(20).max(1000) });
export const POST: RequestHandler = async ({ request }) => {
  const p = Body.safeParse(await request.json().catch(() => null));
  if (!p.success) return json({ ok: false }, { status: 400 });
  return json({ ok: true, ...(await forgetPhone(p.data.e)) });
};
