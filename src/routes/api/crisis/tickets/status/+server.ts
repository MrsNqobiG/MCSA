import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { requestState } from '$lib/server/triage';

/**
 * N21 — where is his own request? A state word only: no id, no name, no time. Someone else's request and one that does
 * not exist get the same answer. The reference travels in the body, so it is never in an address or a log. The numbers
 * are on his screen whatever this says; a failure here only means the line stays as it was.
 */
const Body = z.object({ ref: z.uuid() });

export const POST: RequestHandler = async ({ request, locals }) => {
  if (!locals.session) return json({ ok: false, helpUrl: '/help' }, { status: 401 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return json({ ok: false, helpUrl: '/help' }, { status: 400 });
  try {
    const state = await requestState(parsed.data.ref, locals.session.accountId);
    return state ? json({ ok: true, state, helpUrl: '/help' }) : json({ ok: false, helpUrl: '/help' }, { status: 404 });
  } catch {
    return json({ ok: false, helpUrl: '/help' }, { status: 503 });
  }
};
