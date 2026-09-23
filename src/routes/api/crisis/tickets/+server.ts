import { json } from '@sveltejs/kit';
import { z } from 'zod';
import type { RequestHandler } from './$types';
import { raiseTicket } from '$lib/server/triage';
import { storeConfigured } from '$lib/server/db';
import { hasConsent } from '$lib/server/identity';

/**
 * Raise a crisis ticket. DELIBERATELY NO RATE LIMITER on this route — the crisis
 * path fails open (CLAUDE.md §4). If the clinical store is down or unconfigured,
 * the response still points at the cached card: nothing stands between a man and
 * the numbers.
 */
const Body = z.object({
  source: z.enum(['composer', 'checkin', 'help', 'dm', 'manual']),
  hint: z.enum(['not_safe', 'other_danger', 'heavy']).optional(),
  text: z.string().max(5000).optional()
});

export const POST: RequestHandler = async ({ request, locals }) => {
  let parsed;
  try {
    parsed = Body.safeParse(await request.json());
  } catch {
    parsed = { success: false as const, error: null };
  }
  if (!parsed.success) {
    // even a malformed request gets the help pointer
    return json({ ok: false, helpUrl: '/help' }, { status: 400 });
  }
  if (!storeConfigured('clinical')) {
    return json({ ok: false, helpUrl: '/help', reason: 'store_unavailable' }, { status: 503 });
  }
  try {
    // identity is attached to a ticket ONLY with the man's specific Crisis-features consent (POPIA s26/s27;
    // operator decision 23 Sep); without it the ticket is raised as the help path always could — anonymous
    const identified = locals.session ? await hasConsent(locals.session.accountId, 'crisis_features').catch(() => false) : false;
    const res = await raiseTicket({
      raisedBy: identified ? locals.session!.accountId : null,
      source: parsed.data.source,
      hint: parsed.data.hint,
      text: parsed.data.text
    });
    return json({ ok: true, ticketId: res.ticketId, tier: res.tier, helpUrl: '/help' });
  } catch {
    return json({ ok: false, helpUrl: '/help', reason: 'error' }, { status: 500 });
  }
};
